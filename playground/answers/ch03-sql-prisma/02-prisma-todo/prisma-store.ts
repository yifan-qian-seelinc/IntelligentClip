import type { ListQuery, ListResult, Todo, TodoStore } from "../../ch02-http-express/02-express-todo/store"
import { Prisma, type PrismaClient } from "./generated/client"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type Row = { id: string; title: string; done: boolean; createdAt: Date }

const toTodo = (row: Row): Todo => ({
  id: row.id,
  title: row.title,
  done: row.done,
  createdAt: row.createdAt.toISOString()
})

const isNotFound = (err: unknown) =>
  err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025"

export class PrismaTodoStore implements TodoStore {
  constructor(private prisma: PrismaClient) {}

  async list({ done, page, pageSize }: ListQuery): Promise<ListResult> {
    const where = done === undefined ? {} : { done }
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.todo.findMany({
        where,
        orderBy: [{ createdAt: "asc" }, { seq: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize
      }),
      this.prisma.todo.count({ where })
    ])
    return { items: rows.map(toTodo), total }
  }

  async get(id: string): Promise<Todo | null> {
    if (!UUID.test(id)) return null
    const row = await this.prisma.todo.findUnique({ where: { id } })
    return row ? toTodo(row) : null
  }

  async create(input: { title: string; done?: boolean }): Promise<Todo> {
    return toTodo(await this.prisma.todo.create({ data: { title: input.title, done: input.done ?? false } }))
  }

  async update(id: string, patch: { title?: string; done?: boolean }): Promise<Todo | null> {
    if (!UUID.test(id)) return null
    try {
      return toTodo(await this.prisma.todo.update({ where: { id }, data: patch }))
    } catch (err) {
      if (isNotFound(err)) return null
      throw err
    }
  }

  async remove(id: string): Promise<boolean> {
    if (!UUID.test(id)) return false
    try {
      await this.prisma.todo.delete({ where: { id } })
      return true
    } catch (err) {
      if (isNotFound(err)) return false
      throw err
    }
  }
}
