/**
 * Encouragement service.
 *
 * Manages a mixed pool of built-in and user-custom encouragement phrases.
 * Built-in phrases live in memory and are seeded to the database on first use.
 * Custom phrases are persisted through the EncouragementRepository.
 *
 * getRandom() implements a sliding-window de-duplication mechanism:
 * the last 10 returned IDs are tracked so the same phrase won't be repeated
 * within a short interval.
 */

import { EncouragementRepository } from '@/storage/repositories/encouragement.repo';
import { generateId } from '@/utils/id';
import { BUILT_IN_PHRASES } from './built-in-phrases';
import type { Encouragement, IEncouragementService } from './types';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Maximum number of recent IDs to track for de-duplication. */
const MAX_RECENT_IDS = 10;

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

export class EncouragementService implements IEncouragementService {
  private readonly repo: EncouragementRepository;

  /** Set of built-in phrase IDs (populated after seeding). */
  private builtInIds: Set<string> = new Set();

  /** Sliding window of recently returned phrase IDs to avoid repetition. */
  private recentIds: string[] = [];

  /** Promise that resolves once the built-in seed has completed. */
  private seedPromise: Promise<void>;

  /**
   * Static lock to prevent concurrent seeds on the same database.
   *
   * Multiple EncouragementService instances that share the same underlying
   * IDatabase could otherwise race while inserting built-in phrases.
   */
  private static readonly seedLocks = new WeakMap<EncouragementRepository, Promise<void>>();

  // -----------------------------------------------------------------------
  // Constructor
  // -----------------------------------------------------------------------

  constructor(repo: EncouragementRepository) {
    this.repo = repo;

    // Serialise seeding per repository to avoid concurrent INSERT races.
    const existingLock = EncouragementService.seedLocks.get(repo);
    const previous = existingLock ?? Promise.resolve();
    this.seedPromise = previous.then(() => this.seedBuiltInPhrases());
    EncouragementService.seedLocks.set(repo, this.seedPromise);
  }

  // -----------------------------------------------------------------------
  // Public API
  // -----------------------------------------------------------------------

  /** @inheritdoc */
  async getRandom(): Promise<Encouragement> {
    await this.seedPromise;

    const all = await this.repo.listAll();
    if (all.length === 0) {
      throw new Error('No encouragement phrases available. Seed may have failed.');
    }

    // Collect IDs that are NOT in the recent window.
    const recentSet = new Set(this.recentIds);
    let candidates = all.filter((e) => !recentSet.has(e.id));

    // If every phrase has been shown recently, reset and start fresh.
    if (candidates.length === 0) {
      candidates = all;
      this.recentIds = [];
    }

    // Pick one at random.
    const index = Math.floor(Math.random() * candidates.length);
    const picked = candidates[index];

    // Maintain the sliding window.
    this.recentIds.push(picked.id);
    if (this.recentIds.length > MAX_RECENT_IDS) {
      this.recentIds.shift();
    }

    return picked;
  }

  /** @inheritdoc */
  async listAll(): Promise<Encouragement[]> {
    await this.seedPromise;
    return this.repo.listAll();
  }

  /** @inheritdoc */
  async add(text: string): Promise<Encouragement> {
    await this.seedPromise;
    return this.repo.create({
      id: generateId(),
      text,
      isBuiltin: false,
      createdAt: Date.now(),
    });
  }

  /** @inheritdoc */
  async update(id: string, text: string): Promise<void> {
    await this.seedPromise;

    if (this.builtInIds.has(id)) {
      throw new Error('Cannot edit a built-in encouragement phrase.');
    }

    const result = await this.repo.update(id, { text });
    if (!result) {
      throw new Error(`Encouragement phrase with id '${id}' not found.`);
    }
  }

  /** @inheritdoc */
  async delete(id: string): Promise<void> {
    await this.seedPromise;

    if (this.builtInIds.has(id)) {
      throw new Error('Cannot delete a built-in encouragement phrase.');
    }

    await this.repo.delete(id);
  }

  // -----------------------------------------------------------------------
  // Internal helpers
  // -----------------------------------------------------------------------

  /**
   * Insert built-in phrases into the database if they haven't been seeded yet.
   *
   * Uses `listBuiltin` to detect whether seeding has already occurred.
   * Each built-in phrase receives a generated UUID so multiple devices can
   * seed independently without ID collisions.
   */
  private async seedBuiltInPhrases(): Promise<void> {
    const existing = await this.repo.listBuiltin();
    if (existing.length > 0) {
      // Already seeded — rebuild the in-memory ID set.
      for (const e of existing) {
        this.builtInIds.add(e.id);
      }
      return;
    }

    // First-time seed.
    const now = Date.now();
    for (const phrase of BUILT_IN_PHRASES) {
      const created = await this.repo.create({
        id: generateId(),
        text: phrase.text,
        isBuiltin: true,
        createdAt: now,
      });
      this.builtInIds.add(created.id);
    }
  }
}
