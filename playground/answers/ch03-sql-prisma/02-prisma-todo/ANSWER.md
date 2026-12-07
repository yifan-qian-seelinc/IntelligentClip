# 3.2 里程碑：Prisma 持久化：答案

## 怎样算做对了

1. `pnpm s3:milestone` 的 21 个测试全部通过：第 2 章的 20 个接口测试原样再跑一遍，加上 1 个“数据真的写进了数据库”。
2. **连续跑 3 次都通过**。如果有时过、有时不过，大概率是排序不稳定，见下面的第一条常见错误。
3. 用 Prisma Studio（`pnpm s3:studio`）能看到 `todos` 表，列名是 `created_at` 这种下划线风格。
4. `prisma/migrations/` 下有一个迁移文件，内容和下面的标准答案基本一致。

标准答案：[schema.prisma](./prisma/schema.prisma)、[prisma-store.ts](./prisma-store.ts)、[迁移文件](./prisma/migrations/20260301000000_init/migration.sql)

生成迁移的命令（数据库要先启动，见章节 README）：

```bash
pnpm s3:migrate --name init
```

## 常见错误

| 写法 | 结果 |
| --- | --- |
| 只按 `createdAt` 排序 | 测试“page 和 pageSize”**偶尔**失败，报 `expected [ 't4', 't3' ] to deeply equal [ 't3', 't4' ]`。测试是连续插入数据的，同一毫秒里插入的两条数据 `createdAt` 相同，它们的先后顺序就是随机的。PGlite 的时钟只精确到毫秒，这个问题比真正的 PostgreSQL（微秒）更容易出现 |
| 用 `id` 作为第二排序键 | 解决了“随机”，但没解决“顺序”：uuid 是随机生成的，按 uuid 排序和插入顺序无关，测试仍然会偶尔失败 |
| `findUnique` 查不到时直接返回 null，但 `update` / `delete` 不处理异常 | 不存在的 id 会让 Prisma 抛出 P2025 错误，变成 500 而不是 404 |
| 用户传入的 id 不是合法的 uuid，直接交给 Prisma | PostgreSQL 报“invalid input syntax for type uuid”，变成 500。标准答案先用正则检查，不合法就当作不存在 |
| 列表接口分两次查询 `findMany` 和 `count`，不在同一个事务里 | 能通过测试，但两次查询之间如果有人插入了数据，总数和列表就对不上 |
| 修改 schema 后忘了 `pnpm s3:generate` | TypeScript 报找不到新字段，或者运行时报字段不存在 |
| 直接修改已经执行过的迁移文件 | Prisma 会检测到迁移文件被改过（checksum 不一致），拒绝继续执行。要改表结构就新建一个迁移 |

## 讲解

- **标准答案怎么解决排序问题**：加了一个自增列 `seq`，排序时用 `ORDER BY created_at, seq`。自增列由数据库保证严格递增，所以排序永远稳定。另一种方案是用 UUID v7 作为主键（它的前 48 位是时间戳），这样按 id 排序就等于按插入时间排序，不需要额外的列。
- **为什么索引是 `(done, created_at, seq)`**：列表接口的查询是 `WHERE done = ? ORDER BY created_at, seq`，复合索引的列顺序和查询保持一致，数据库可以直接按索引顺序读出结果，不用再排序。不按 done 过滤时，这个索引用不上（复合索引只能从最左边的列开始用），所以还要单独建一个 `(created_at, seq)` 的索引。
- **`@map` 和 `@@map`**：数据库的惯例是下划线命名（`created_at`），TypeScript 的惯例是驼峰命名（`createdAt`），`@map` 让两边都用自己的惯例。
- **Prisma 7 的变化**：连接信息从 `schema.prisma` 移到了 `prisma.config.ts`；生成的客户端默认输出到你指定的目录，而不是 `node_modules`；连接数据库要通过驱动适配器（这里用的是 `@prisma/adapter-pg`）。网上的教程大多是 Prisma 5、6 的写法，看到 `datasource` 里写着 `url = env("DATABASE_URL")` 就说明是旧写法。
- **迁移文件是团队协作的契约**：迁移文件要提交到 git，同事拉取代码后执行 `prisma migrate deploy` 就能得到和你一样的表结构，生产环境部署时执行的也是同一批文件。
