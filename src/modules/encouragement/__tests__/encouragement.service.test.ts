/**
 * Tests for EncouragementService.
 *
 * Uses an in-memory SQLite database (via createTestDatabase) so the tests
 * run without native Expo dependencies.
 */

import { createTestDatabase } from '@/storage/test-helpers';
import { EncouragementRepository } from '@/storage/repositories/encouragement.repo';
import { EncouragementService } from '../encouragement.service';
import { BUILT_IN_PHRASES } from '../built-in-phrases';
import type { IDatabase } from '@/storage/types';
import type { Encouragement } from '../types';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function collectRandom(service: EncouragementService, n: number): Promise<Encouragement[]> {
  const results: Encouragement[] = [];
  for (let i = 0; i < n; i++) {
    results.push(await service.getRandom());
  }
  return results;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('EncouragementService', () => {
  let db: IDatabase;
  let repo: EncouragementRepository;
  let service: EncouragementService;

  beforeEach(async () => {
    db = await createTestDatabase();
    repo = new EncouragementRepository(db);
    service = new EncouragementService(repo);
  });

  afterEach(async () => {
    await db.close();
  });

  // ---- seed ----------------------------------------------------------------

  describe('seed', () => {
    it('should seed all built-in phrases into the database', async () => {
      const all = await service.listAll();
      expect(all.length).toBe(BUILT_IN_PHRASES.length);

      const builtins = all.filter((e) => e.isBuiltin);
      expect(builtins.length).toBe(BUILT_IN_PHRASES.length);

      // Every built-in text should be present.
      const texts = new Set(builtins.map((e) => e.text));
      for (const phrase of BUILT_IN_PHRASES) {
        expect(texts.has(phrase.text)).toBe(true);
      }
    });

    it('should not duplicate built-in phrases when service is re-created on the same DB', async () => {
      // Re-create service with the same repo — seed should be a no-op thanks
      // to the static WeakMap lock that serialises seeds per repository.
      const service2 = new EncouragementService(repo);
      const all = await service2.listAll();
      expect(all.length).toBe(BUILT_IN_PHRASES.length);
    });
  });

  // ---- getRandom ------------------------------------------------------------

  describe('getRandom', () => {
    it('should return a valid encouragement object', async () => {
      const result = await service.getRandom();
      expect(result).toBeDefined();
      expect(typeof result.id).toBe('string');
      expect(result.id.length).toBeGreaterThan(0);
      expect(typeof result.text).toBe('string');
      expect(result.text.length).toBeGreaterThan(0);
      expect(typeof result.isBuiltin).toBe('boolean');
      expect(typeof result.createdAt).toBe('number');
    });

    it('should return different phrases across multiple calls', async () => {
      const results = await collectRandom(service, 20);
      const ids = new Set(results.map((e) => e.id));
      expect(ids.size).toBeGreaterThanOrEqual(15);
    });
  });

  // ---- anti-repeat mechanism ------------------------------------------------

  describe('anti-repeat mechanism', () => {
    it('should not repeat any of the last 10 returned phrases', async () => {
      const first10 = await collectRandom(service, 10);
      const first10Ids = new Set(first10.map((e) => e.id));
      const eleventh = await service.getRandom();
      expect(first10Ids.has(eleventh.id)).toBe(false);
    });

    it('should reset the recent window when all candidates are exhausted', async () => {
      // Delete all seeded built-in phrases.
      const all = await service.listAll();
      for (const e of all) {
        await repo.delete(e.id);
      }

      // Insert exactly 3 custom phrases so the pool < MAX_RECENT_IDS (10).
      const ids: string[] = [];
      for (let i = 0; i < 3; i++) {
        const created = await repo.create({
          id: `test-id-${i}`,
          text: `Custom phrase ${i}`,
          isBuiltin: false,
          createdAt: Date.now(),
        });
        ids.push(created.id);
      }

      // 3 calls — all 3 should be different.
      const first3 = await collectRandom(service, 3);
      const first3Ids = new Set(first3.map((e) => e.id));
      expect(first3Ids.size).toBe(3);

      // 4th call: all 3 IDs are in recentIds, window resets.
      const fourth = await service.getRandom();
      expect(fourth).toBeDefined();
      expect(ids.includes(fourth.id)).toBe(true);

      // 5th call should also work.
      const fifth = await service.getRandom();
      expect(fifth).toBeDefined();
    });
  });

  // ---- listAll --------------------------------------------------------------

  describe('listAll', () => {
    it('should return all built-in phrases initially', async () => {
      const all = await service.listAll();
      expect(all.length).toBe(BUILT_IN_PHRASES.length);
      expect(all.every((e) => e.isBuiltin)).toBe(true);
    });

    it('should include custom phrases when added', async () => {
      await repo.create({
        id: 'custom-1',
        text: 'My custom phrase',
        isBuiltin: false,
        createdAt: Date.now(),
      });

      const all = await service.listAll();
      const customs = all.filter((e) => !e.isBuiltin);
      expect(customs.length).toBe(1);
      expect(customs[0].text).toBe('My custom phrase');

      expect(all.length).toBe(BUILT_IN_PHRASES.length + 1);
    });
  });

  // ---- edge cases -----------------------------------------------------------

  describe('edge cases', () => {
    it('getRandom should throw when the database is completely empty', async () => {
      const all = await service.listAll();
      for (const e of all) {
        await repo.delete(e.id);
      }

      await expect(service.getRandom()).rejects.toThrow(
        'No encouragement phrases available',
      );
    });

    it('getRandom should return varied results across many calls', async () => {
      const results: string[] = [];
      for (let i = 0; i < 100; i++) {
        const e = await service.getRandom();
        results.push(e.id);
      }

      // With 56 phrases and 100 calls, at least 10 unique IDs should appear.
      expect(new Set(results).size).toBeGreaterThanOrEqual(10);
    });
  });
});
