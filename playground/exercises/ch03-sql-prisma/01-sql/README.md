# 3.1 SQL、索引和事务

所属：第 3 章前半部分，约 8 小时。测试使用内存里的 PGlite 数据库，不需要安装 PostgreSQL。

## 读什么

1. [PostgreSQL 中文教程：SQL 语言](http://www.postgres.cn/docs/current/tutorial-sql.html)：读 2.1 到 2.9，内容包括建表、查询、连接、聚合、更新和删除。
2. [PostgreSQL 文档：SELECT](https://www.postgresql.org/docs/current/sql-select.html)：用来查 `DISTINCT ON`、`LIMIT`/`OFFSET`、`GROUP BY`/`HAVING` 的用法。
3. [PostgreSQL 文档：窗口函数教程](https://www.postgresql.org/docs/current/tutorial-window.html)：做 q09 之前读。
4. [PostgreSQL 文档：索引简介](https://www.postgresql.org/docs/current/indexes-intro.html) 和 [Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)：只读第一小节。
5. [PostgreSQL 文档：事务](https://www.postgresql.org/docs/current/tutorial-transactions.html)。
6. [OWASP：SQL 注入](https://owasp.org/www-community/attacks/SQL_Injection)。
7. 拓展：[SQLBolt](https://sqlbolt.com/)，一个交互式的 SQL 练习网站，每课 10 分钟，适合先热身。

## 怎么学

1. 先读 `schema.sql` 和 `seed.sql`，在纸上画出 4 张表之间的关系。
2. q01-q11 每天做 2-3 道。写之前先想好要用哪些表、怎么连接、需要分组吗。
3. 做完查询题，再做索引题：先理解为什么 2 万行数据时会走 Seq Scan，加了索引后为什么会变成 Index Scan。
4. 最后做 `transaction.ts` 里的 `mergeTags`。

## 题目

| 题 | 内容 | 对应的测试 |
| --- | --- | --- |
| q01-q03 | 基础查询、模糊匹配、分组统计 | `pnpm s3 -t "q0[1-3]"` |
| q04-q06 | 内连接、左连接、多对多 | `pnpm s3 -t "q0[4-6]"` |
| q07-q09 | HAVING、分页、每组取最新 | `pnpm s3 -t "q0[7-9]"` |
| q10-q11 | NOT EXISTS、NULL 和聚合 | `pnpm s3 -t "q1"` |
| 索引 | `createUrlIndexSql` | 按 url 查询走索引 |
| 事务 | `mergeTags` | “01 事务：mergeTags”下的 5 个测试 |

## 做完之后

对照 [答案](../../../answers/ch03-sql-prisma/01-sql/ANSWER.md)。q09 的答案里给出了三种写法。
