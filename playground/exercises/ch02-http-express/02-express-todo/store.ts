export type Todo = {
  id: string
  title: string
  done: boolean
  createdAt: string
}

export type ListQuery = { done?: boolean; page: number; pageSize: number }
export type ListResult = { items: Todo[]; total: number }

/**
 * 数据存取接口。app.ts 只依赖这个接口，不关心数据存在哪里：
 * 阶段 2 用内存实现，阶段 3 换成 PostgreSQL 实现，app.ts 一行都不用改。
 * 这就是"依赖倒置"，也是阶段 4 NestJS 依赖注入要解决的问题。
 */
export interface TodoStore {
  list(query: ListQuery): Promise<ListResult>
  get(id: string): Promise<Todo | null>
  create(input: { title: string; done?: boolean }): Promise<Todo>
  /** 不存在时返回 null */
  update(id: string, patch: { title?: string; done?: boolean }): Promise<Todo | null>
  /** 删除成功返回 true，不存在返回 false */
  remove(id: string): Promise<boolean>
}

/**
 * 内存实现。
 * - list 按创建时间从旧到新排序；page 从 1 开始；total 是过滤后的总条数
 * - create 时 id 用 node:crypto 的 randomUUID，createdAt 用 new Date().toISOString()，done 默认 false
 */
export class InMemoryTodoStore implements TodoStore {
  async list(query: ListQuery): Promise<ListResult> {
    throw new Error("TODO")
  }

  async get(id: string): Promise<Todo | null> {
    throw new Error("TODO")
  }

  async create(input: { title: string; done?: boolean }): Promise<Todo> {
    throw new Error("TODO")
  }

  async update(id: string, patch: { title?: string; done?: boolean }): Promise<Todo | null> {
    throw new Error("TODO")
  }

  async remove(id: string): Promise<boolean> {
    throw new Error("TODO")
  }
}
