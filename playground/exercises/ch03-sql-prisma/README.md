# 第 3 章：SQL 与 Prisma（第 6-8 周）

目标：会写常用 SQL，理解索引和事务，并用 Prisma 把阶段 2 的 API 接到真实的 PostgreSQL 上。

这是前端转后端最大的短板，花 3 周是值得的。

| 节 | 内容 | 周 |
| --- | --- | --- |
| [3.1](./01-sql/README.md) | SQL、索引和事务 | 6-7 |
| [3.2](./02-prisma-todo/README.md) | 里程碑：Prisma 版待办事项存储 | 8 |

每一节的 README 都写了要读哪些文档、怎么学、要做哪几道题。答案在 [answers/ch03-sql-prisma](../../answers/ch03-sql-prisma)。

## 第一部分：SQL 练习（不用装数据库）

`01-sql` 里的练习用 [PGlite](https://pglite.dev)（编译成 WebAssembly 的真 PostgreSQL）运行，装完依赖就能做。练习的数据表是简化版的 IntelligentClip：用户、剪藏、标签。

```bash
pnpm s3              # 跑 SQL 练习的测试
pnpm s3:watch        # 保存后自动重跑
```

- `schema.sql`、`seed.sql`：表结构和示例数据，先读懂，不用改
- `queries.ts`：11 道查询题加 1 道索引题
- `transaction.ts`：用事务实现"合并标签"

## 第二部分：Prisma 里程碑（需要数据库）

二选一启动 PostgreSQL：

```bash
# 方式 A（推荐，和工作中一致）：先安装 Docker Desktop 或 OrbStack
pnpm s3:db

# 方式 B（不想装 Docker）：用 PGlite 起一个本地服务，数据保存在 exercises/ch03-sql-prisma/.pglite-data
# 这条命令会占住终端，在另一个终端继续操作
pnpm s3:db:lite
```

两种方式的默认连接地址都是 `postgresql://postgres:postgres@127.0.0.1:5432/postgres`。要换地址的话，在 `playground/.env` 里写 `DATABASE_URL=...`。

然后：

1. 在 `02-prisma-todo/prisma/schema.prisma` 里定义 `Todo` 模型
2. `pnpm s3:migrate --name init`：生成迁移文件并建表。去看看生成的 `migration.sql`，对照你写的 schema
3. 实现 `02-prisma-todo/prisma-store.ts`
4. `pnpm s3:milestone`：用阶段 2 的同一套 API 测试，验证 PostgreSQL 版本
5. `pnpm s3:studio`：打开 Prisma Studio，在浏览器里直接查看表里的数据

在定义 `Todo` 模型之前，`pnpm typecheck` 会报 `Property 'todo' does not exist`，这是正常的。

## 每日安排（每天 1 小时）

| 天 | 内容 | 练习 |
| --- | --- | --- |
| 1 | 关系型数据库基础：表、行、列、主键、外键；读懂 `schema.sql` | 无 |
| 2 | `SELECT`、`WHERE`、`ORDER BY`、`LIMIT`、`ILIKE` | q01、q02 |
| 3 | 聚合函数与 `GROUP BY` | q03 |
| 4 | `JOIN` 与 `LEFT JOIN`：画图理解两者的区别 | q04、q05 |
| 5 | 多对多关系与中间表；`HAVING` | q06、q07 |
| 6 | 分页：`OFFSET` 分页和游标分页的区别（面试常问） | q08 |
| 7 | 复习本周内容 | 无 |
| 8 | 窗口函数、`DISTINCT ON`、子查询、CTE（`WITH`） | q09 |
| 9 | `EXISTS`；`NULL` 的三值逻辑 | q10、q11 |
| 10 | 索引：B-Tree 原理，用 `EXPLAIN` 看执行计划；联合索引的最左前缀原则 | 索引题 |
| 11 | 事务与 ACID；`INSERT`、`UPDATE`、`DELETE`；SQL 注入与参数化查询 | `transaction.ts` |
| 12 | 事务隔离级别；表设计范式（了解即可） | `transaction.ts` 完成 |
| 13 | 用 Docker 启动 PostgreSQL（或者用方式 B）；用数据库客户端连上去 | 无 |
| 14 | 复习本周内容 | 无 |
| 15 | Prisma 入门：schema 语法、`migrate dev`、生成客户端 | 定义 `Todo` 模型 |
| 16 | Prisma 增删改查：`findMany`、`create`、`update`、`delete` | `create`、`get` |
| 17 | 分页、过滤、排序；`$transaction` | `list` |
| 18 | Prisma 的错误码；为什么 ORM 不能完全替代 SQL | `update`、`remove` |
| 19 | 修改 schema（比如给 Todo 加个 `priority` 字段），再生成一次迁移，看看迁移文件的变化 | 里程碑完成 |
| 20 | 用 Prisma 的 `include` 写一对多关联查询（可以试着把 `01-sql` 的表结构用 Prisma 表达出来） | 无 |
| 21 | 阶段总结 | 无 |

## 阅读资料

- [PostgreSQL 官方教程](https://www.postgresql.org/docs/current/tutorial.html)：第 2、3 章
- [Use The Index, Luke](https://use-the-index-luke.com/zh-Hans)：讲索引最好的免费资料，有中文版
- [Prisma 文档](https://www.prisma.io/docs)：Prisma schema、Prisma Client、Prisma Migrate 三部分

## 自测问题

1. `LEFT JOIN` 和 `INNER JOIN` 结果有什么区别？什么时候 `LEFT JOIN` 后面的 `WHERE` 会让它变成 `INNER JOIN`？
2. 建了索引为什么还可能不走索引？
3. 事务的 ACID 分别是什么意思？
4. `OFFSET` 分页在数据量大时有什么问题？怎么解决？
5. 迁移文件为什么要提交到 Git？
