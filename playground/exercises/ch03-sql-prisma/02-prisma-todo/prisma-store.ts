import type { ListQuery, ListResult, Todo, TodoStore } from "../../ch02-http-express/02-express-todo/store"
import type { PrismaClient } from "./generated/client"

/**
 * 用 Prisma + PostgreSQL 实现阶段 2 定义的 TodoStore 接口。
 * 实现完以后，阶段 2 的整套 API 测试会用这个 store 再跑一遍。
 *
 * 注意：
 * - createdAt 对外是 ISO 字符串，数据库里是 DateTime，需要转换
 * - list 要按 createdAt 升序；total 是过滤后的总数，不是当前页的条数；items 和 total 最好在一个事务里查
 * - id 列是 uuid 类型，传入不合法的 uuid（比如 "abc"）时 PostgreSQL 会报错，应当当作"不存在"处理
 * - update / remove 遇到不存在的记录时，Prisma 会抛出错误码为 "P2025" 的异常
 */
export class PrismaTodoStore implements TodoStore {
  constructor(private prisma: PrismaClient) {}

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
