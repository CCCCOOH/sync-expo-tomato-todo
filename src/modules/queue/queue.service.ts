import { QueueRepository } from '@/storage/repositories/queue.repo';
import { TaskRepository } from '@/storage/repositories/task.repo';
import { CategoryRepository } from '@/storage/repositories/category.repo';
import { ValidationError } from '@/storage/types';
import { generateId } from '@/utils/id';
import type { QueueItem, CreateQueueItemDTO, UpdateQueueItemDTO } from './types';

export interface EnrichedQueueItem extends QueueItem {
  taskName: string;
  categoryName: string;
  categoryColor: string;
}

export class QueueService {
  constructor(
    private readonly queueRepo: QueueRepository,
    private readonly taskRepo: TaskRepository,
    private readonly categoryRepo: CategoryRepository,
  ) {}

  async add(data: CreateQueueItemDTO): Promise<QueueItem> {
    const task = await this.taskRepo.findById(data.taskId);
    if (!task) throw new ValidationError(`Task '${data.taskId}' not found`);

    const maxOrder = await this.queueRepo.getMaxSortOrder();
    return this.queueRepo.create({
      id: generateId(),
      taskId: data.taskId,
      focusDuration: data.focusDuration ?? task.defaultFocusDuration,
      restDuration: data.restDuration ?? task.defaultRestDuration,
      sortOrder: maxOrder + 1,
      createdAt: Date.now(),
    });
  }

  async update(id: string, data: UpdateQueueItemDTO): Promise<QueueItem | null> {
    if (data.taskId !== undefined) {
      const task = await this.taskRepo.findById(data.taskId);
      if (!task) throw new ValidationError(`Task '${data.taskId}' not found`);
    }
    return this.queueRepo.update(id, data);
  }

  async remove(id: string): Promise<void> {
    await this.queueRepo.delete(id);
  }

  async clear(): Promise<void> {
    await this.queueRepo.deleteAll();
  }

  async list(): Promise<QueueItem[]> {
    return this.queueRepo.listOrdered();
  }

  async reorder(orderedIds: string[]): Promise<void> {
    await this.queueRepo.bulkUpdateOrder(orderedIds);
  }

  async listEnriched(): Promise<EnrichedQueueItem[]> {
    const items = await this.list();
    const result: EnrichedQueueItem[] = [];

    for (const item of items) {
      const task = await this.taskRepo.findById(item.taskId);
      let categoryName = '';
      let categoryColor = '#6750A4';
      if (task) {
        const category = await this.categoryRepo.findById(task.categoryId);
        if (category) {
          categoryName = category.name;
          categoryColor = category.color;
        }
      }
      result.push({
        ...item,
        taskName: task?.name ?? '(已删除)',
        categoryName,
        categoryColor,
      });
    }

    return result;
  }
}
