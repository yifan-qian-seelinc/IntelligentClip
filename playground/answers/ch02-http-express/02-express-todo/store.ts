import { randomUUID } from "node:crypto"

export type Todo = {
  id: string
  title: string
  done: boolean
  createdAt: string
}

export type ListQuery = { done?: boolean; page: number; pageSize: number }
export type ListResult = { items: Todo[]; total: number }

export interface TodoStore {
  list(query: ListQuery): Promise<ListResult>
  get(id: string): Promise<Todo | null>
  create(input: { title: string; done?: boolean }): Promise<Todo>
  /** 不存在时返回 null */
  update(id: string, patch: { title?: string; done?: boolean }): Promise<Todo | null>
  /** 删除成功返回 true，不存在返回 false */
  remove(id: string): Promise<boolean>
}

export class InMemoryTodoStore implements TodoStore {
  // Map 会记住插入顺序，遍历出来的就是“按创建时间从旧到新”
  private todos = new Map<string, Todo>()

  async list({ done, page, pageSize }: ListQuery): Promise<ListResult> {
    const matched = [...this.todos.values()].filter((t) => done === undefined || t.done === done)
    const start = (page - 1) * pageSize
    return {
      items: matched.slice(start, start + pageSize).map((t) => ({ ...t })),
      total: matched.length
    }
  }

  async get(id: string): Promise<Todo | null> {
    const todo = this.todos.get(id)
    return todo ? { ...todo } : null
  }

  async create(input: { title: string; done?: boolean }): Promise<Todo> {
    const todo: Todo = {
      id: randomUUID(),
      title: input.title,
      done: input.done ?? false,
      createdAt: new Date().toISOString()
    }
    this.todos.set(todo.id, todo)
    return { ...todo }
  }

  async update(id: string, patch: { title?: string; done?: boolean }): Promise<Todo | null> {
    const todo = this.todos.get(id)
    if (!todo) return null
    if (patch.title !== undefined) todo.title = patch.title
    if (patch.done !== undefined) todo.done = patch.done
    return { ...todo }
  }

  async remove(id: string): Promise<boolean> {
    return this.todos.delete(id)
  }
}
