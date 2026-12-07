import { afterAll, beforeAll, describe, it } from "vitest"

import { describeTodoApi } from "../../ch02-http-express/02-express-todo/api-contract"
import { databaseUrl } from "./database-url"
import { createPrismaClient } from "./prisma-client"
import { PrismaTodoStore } from "./prisma-store"

const prisma = createPrismaClient()

beforeAll(async () => {
  try {
    await prisma.$queryRaw`SELECT 1`
  } catch (err) {
    throw new Error(
      `连不上数据库 ${databaseUrl()}。先按 exercises/ch03-sql-prisma/README.md 启动数据库并执行 pnpm s3:migrate。\n${err}`
    )
  }
})

afterAll(async () => {
  await prisma.$disconnect()
})

describeTodoApi("里程碑：同一套 API 测试，换成 PostgreSQL 存储", async () => {
  await prisma.todo.deleteMany()
  return new PrismaTodoStore(prisma)
})

describe("数据持久化", () => {
  it("数据真的写进了数据库", async () => {
    const store = new PrismaTodoStore(prisma)
    const todo = await store.create({ title: "persisted" })
    const fresh = createPrismaClient()
    const row = await fresh.todo.findUnique({ where: { id: todo.id } })
    await fresh.$disconnect()
    if (row?.title !== "persisted") throw new Error("用另一个连接查不到刚写入的数据")
  })
})
