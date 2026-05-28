export interface QueueItem {
  id: string;
  taskId: string;
  focusDuration: number;
  restDuration: number;
  sortOrder: number;
  createdAt: number;
}

export interface CreateQueueItemDTO {
  taskId: string;
  focusDuration?: number;
  restDuration?: number;
}

export interface UpdateQueueItemDTO {
  taskId?: string;
  focusDuration?: number;
  restDuration?: number;
}
