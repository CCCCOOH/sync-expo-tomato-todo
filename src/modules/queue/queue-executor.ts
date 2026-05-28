/**
 * Queue Executor.
 *
 * Drives sequential execution of queue items: focus → rest → next focus.
 * Integrates with TimerProvider to control the timer and handles phase
 * transitions automatically.
 */

import type { EnrichedQueueItem } from './queue.service';

export type QueuePhase = 'idle' | 'focus' | 'rest' | 'completed';

export interface QueueProgress {
  currentIndex: number;
  totalItems: number;
  currentPhase: QueuePhase;
  currentItem: EnrichedQueueItem | null;
  nextItem: EnrichedQueueItem | null;
}

export type QueueEventCallback = (event: QueueEvent) => void;

export interface QueueEvent {
  type: 'focus-start' | 'focus-complete' | 'rest-start' | 'rest-complete' | 'queue-complete' | 'stopped';
  currentItem: EnrichedQueueItem | null;
  nextItem: EnrichedQueueItem | null;
  progress: QueueProgress;
}

export class QueueExecutor {
  private items: EnrichedQueueItem[] = [];
  private currentIndex: number = -1;
  private currentPhase: QueuePhase = 'idle';
  private listeners: Set<QueueEventCallback> = new Set();

  get progress(): QueueProgress {
    return {
      currentIndex: this.currentIndex,
      totalItems: this.items.length,
      currentPhase: this.currentPhase,
      currentItem: this.currentIndex >= 0 ? this.items[this.currentIndex] : null,
      nextItem: this.currentIndex + 1 < this.items.length ? this.items[this.currentIndex + 1] : null,
    };
  }

  loadQueue(items: EnrichedQueueItem[]): void {
    this.items = items;
    this.currentIndex = -1;
    this.currentPhase = 'idle';
  }

  start(): { taskId: string; taskName: string; focusDuration: number } | null {
    if (this.items.length === 0) return null;
    this.currentIndex = 0;
    this.currentPhase = 'focus';
    const item = this.items[0];
    this.emit('focus-start');
    return {
      taskId: item.taskId,
      taskName: item.taskName,
      focusDuration: item.focusDuration,
    };
  }

  onFocusComplete(): { taskId: string; taskName: string; focusDuration: number } | null {
    const current = this.currentItem;
    if (!current) return null;

    this.emit('focus-complete');

    // Start rest phase
    if (current.restDuration > 0) {
      this.currentPhase = 'rest';
      this.emit('rest-start');
      return null; // Caller should start rest timer externally
    }

    return this.advanceToNext();
  }

  onRestComplete(): { taskId: string; taskName: string; focusDuration: number } | null {
    this.emit('rest-complete');
    return this.advanceToNext();
  }

  skipRest(): { taskId: string; taskName: string; focusDuration: number } | null {
    if (this.currentPhase !== 'rest') return null;
    return this.advanceToNext();
  }

  skipToNext(): { taskId: string; taskName: string; focusDuration: number } | null {
    // Skip current item entirely and go to next
    return this.advanceToNext();
  }

  stop(): void {
    this.currentPhase = 'idle';
    this.emit('stopped');
  }

  getCurrentRestDuration(): number {
    const current = this.currentItem;
    return current?.restDuration ?? 0;
  }

  getNextItem(): EnrichedQueueItem | null {
    return this.progress.nextItem;
  }

  private get currentItem(): EnrichedQueueItem | null {
    return this.currentIndex >= 0 && this.currentIndex < this.items.length
      ? this.items[this.currentIndex]
      : null;
  }

  private advanceToNext(): { taskId: string; taskName: string; focusDuration: number } | null {
    this.currentIndex++;
    if (this.currentIndex >= this.items.length) {
      this.currentPhase = 'completed';
      this.emit('queue-complete');
      return null;
    }

    this.currentPhase = 'focus';
    const item = this.items[this.currentIndex];
    this.emit('focus-start');
    return {
      taskId: item.taskId,
      taskName: item.taskName,
      focusDuration: item.focusDuration,
    };
  }

  onEvent(callback: QueueEventCallback): () => void {
    this.listeners.add(callback);
    return () => { this.listeners.delete(callback); };
  }

  private emit(type: QueueEvent['type']): void {
    const event: QueueEvent = {
      type,
      currentItem: this.currentItem,
      nextItem: this.getNextItem(),
      progress: this.progress,
    };
    for (const listener of this.listeners) {
      listener(event);
    }
  }
}
