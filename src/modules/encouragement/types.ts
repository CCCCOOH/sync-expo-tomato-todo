/**
 * Encouragement module type definitions.
 *
 * Defines the Encouragement entity interface (compatible with the storage layer)
 * and the IEncouragementService interface consumed by the UI layer.
 */

// ---------------------------------------------------------------------------
// Entity
// ---------------------------------------------------------------------------

/** An encouragement phrase (built-in or custom). */
export interface Encouragement {
  id: string;
  text: string;
  isBuiltin: boolean;
  createdAt: number;
}

// ---------------------------------------------------------------------------
// Service interface
// ---------------------------------------------------------------------------

export interface IEncouragementService {
  /** 随机获取一条鼓励语句（内置 + 自定义混合池，带防重复机制） */
  getRandom(): Promise<Encouragement>;

  /** 获取全量鼓励语句列表（内置 + 自定义） */
  listAll(): Promise<Encouragement[]>;

  /** 添加自定义鼓励语句 */
  add(text: string): Promise<Encouragement>;

  /** 编辑自定义语句（内置语句不可编辑，否则抛出 ValidationError） */
  update(id: string, text: string): Promise<void>;

  /** 删除自定义语句（内置语句不可删除，否则抛出 ValidationError） */
  delete(id: string): Promise<void>;
}
