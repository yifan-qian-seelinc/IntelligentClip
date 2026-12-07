# 3.2 里程碑：Prisma 版待办事项存储

所属：第 3 章后半部分，约 6 小时。用 Prisma 实现第 2 章的 `TodoStore` 接口，同一套 API 测试改用 PostgreSQL 再跑一遍。

## 读什么

1. [Prisma 文档：Prisma schema 概述](https://www.prisma.io/docs/orm/prisma-schema/overview) 和 [Models](https://www.prisma.io/docs/orm/prisma-schema/data-model/models)：重点看 `@id`、`@default`、`@map`、`@@map`、`@@index`、原生类型 `@db.Uuid`。
2. [Prisma 文档：Getting started with Prisma Migrate](https://www.prisma.io/docs/orm/prisma-migrate/getting-started)。
3. [Prisma 文档：CRUD](https://www.prisma.io/docs/orm/prisma-client/queries/crud)，以及 [Pagination](https://www.prisma.io/docs/orm/prisma-client/queries/pagination) 中关于 offset 分页的部分。
4. [Prisma 文档：Transactions](https://www.prisma.io/docs/orm/prisma-client/queries/transactions)：读 `$transaction([])` 那一节。
5. [Prisma 文档：Error reference](https://www.prisma.io/docs/orm/reference/error-reference)：找到 P2025 的说明。

## 怎么学

1. 按 [第 3 章 README](../README.md) 启动数据库。
2. 在 `prisma/schema.prisma` 里写 Todo 模型，然后执行 `pnpm s3:migrate --name init`。打开生成的 `migration.sql`，对照你在 3.1 节里写的 SQL 看一看。
3. 用 `pnpm s3:studio` 打开 Prisma Studio，手动加几条数据。
4. 实现 `prisma-store.ts`，运行 `pnpm s3:milestone`。

## 题目

| 题 | 要做的事 | 对应的测试 |
| --- | --- | --- |
| 1 | Todo 模型和迁移 | 所有测试都依赖它 |
| 2 | `create`、`get` | POST /todos、GET /todos/:id |
| 3 | `list`：分页、过滤、total | GET /todos 下的所有测试 |
| 4 | `update`、`remove`：不存在、非法 uuid | 单个 todo 下的所有测试 |
| 5 | 数据持久化 | 数据真的写进了数据库 |

## 做完之后

对照 [答案](../../../answers/ch03-sql-prisma/02-prisma-todo/ANSWER.md)。
