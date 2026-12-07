# 3.1 SQL：答案

## 怎样算做对了

1. `pnpm s3` 的 17 个测试全部通过：11 道查询题、1 个索引题、5 个事务测试。
2. 每道题你都能说出：用到了哪几张表，为什么要用这种连接，有没有分组。
3. 能读懂 `EXPLAIN` 的输出：建索引之前是 `Seq Scan on clips`，之后是 `Index Scan using clips_url_idx`。

标准答案：[queries.ts](./queries.ts)、[transaction.ts](./transaction.ts)

## 逐题要点

| 题 | 关键点 |
| --- | --- |
| q01 | `WHERE` 过滤，`ORDER BY` 默认就是升序 |
| q02 | `ILIKE` 是 PostgreSQL 的不区分大小写匹配；标准 SQL 写法是 `lower(title) LIKE '%node%'` |
| q03 | `GROUP BY` 之后，SELECT 里只能出现分组列和聚合函数 |
| q04 | 先 `ORDER BY c.id` 再 `LIMIT`。不写 ORDER BY 的 LIMIT 返回的是哪几行没有保证 |
| q05 | **必须用 `count(c.id)`**。用 `count(*)` 的话，Dave 会得到 1 而不是 0：LEFT JOIN 给他生成了一行，只是 clips 那一侧全是 NULL，`count(*)` 数的是行数，`count(列)` 只数非 NULL 的值 |
| q06 | 多对多要经过中间表 `clip_tags`，连接两次 |
| q07 | `WHERE` 在分组之前过滤行，`HAVING` 在分组之后过滤组。“数量超过 3”必须用 HAVING |
| q08 | 第 2 页是 `OFFSET 3`（跳过第一页的 3 条）。页码 n 对应 `OFFSET (n - 1) * pageSize` |
| q09 | 见下面的三种写法 |
| q10 | `NOT EXISTS` 比 `NOT IN` 更安全：子查询里只要有一个 NULL，`NOT IN` 就会返回空 |
| q11 | `avg` 会忽略 NULL。种子数据里 article 的 word_count 恰好都不是 NULL，你可以自己插入一条 NULL 的数据，比较 `avg(word_count)` 和 `sum(word_count) / count(*)` 的结果 |

### q09 的三种写法

三种写法在种子数据上的结果完全一样，都已经实际运行验证过。

**写法一：DISTINCT ON**（标准答案用的这种，PostgreSQL 特有）

```sql
SELECT name, title
FROM (
  SELECT DISTINCT ON (u.id) u.name, c.title
  FROM users u
  JOIN clips c ON c.user_id = u.id
  ORDER BY u.id, c.created_at DESC
) latest
ORDER BY name
```

DISTINCT ON 对每个 `u.id` 只保留**排序后的第一行**，所以内层的 ORDER BY 必须以 `u.id` 开头。外层再按 name 排序，是因为内层的排序是给 DISTINCT ON 用的，不是题目要的顺序。

**写法二：窗口函数 row_number()**（标准 SQL，MySQL 8 也支持）

```sql
SELECT name, title
FROM (
  SELECT u.name, c.title,
         row_number() OVER (PARTITION BY u.id ORDER BY c.created_at DESC) AS rn
  FROM users u
  JOIN clips c ON c.user_id = u.id
) ranked
WHERE rn = 1
ORDER BY name
```

`PARTITION BY` 把数据按用户分成若干组，每组内部按时间编号。想取每组前 3 条，只要改成 `rn <= 3`，这是另外两种写法做不到的。

**写法三：关联子查询**

```sql
SELECT u.name, c.title
FROM users u
JOIN clips c ON c.user_id = u.id
WHERE c.created_at = (SELECT max(c2.created_at) FROM clips c2 WHERE c2.user_id = u.id)
ORDER BY u.name
```

最好理解，但如果同一个用户有两条剪藏的时间完全相同，会返回两行。另外，对每一行都要执行一次子查询，数据量大的时候要靠 `(user_id, created_at)` 上的索引才能跑得快。

**怎么选**：PostgreSQL 项目用写法一；需要“每组前 N 条”或者要兼容其他数据库时用写法二；写法三适合理解思路。

## 事务题的要点

`mergeTags` 的步骤：

1. 查出两个标签的 id，任意一个不存在就抛错。
2. 把源标签的关联复制到目标标签：`INSERT INTO clip_tags SELECT ... ON CONFLICT DO NOTHING`。如果某条剪藏两个标签都有，复制时会和已有的关联冲突，`ON CONFLICT DO NOTHING` 跳过这些行，实现了去重。
3. 删除源标签，`clip_tags` 里相关的行会因为外键的 `ON DELETE CASCADE` 自动删除。

| 写法 | 结果 |
| --- | --- |
| 用 JS 循环逐条插入 | 能通过测试，但 1000 条关联就要 1000 次数据库往返 |
| 没放进事务里 | 测试“中途失败会整体回滚”失败：第 2 步成功、第 3 步失败时，数据就停留在一半的状态 |
| 用字符串拼接 SQL：`` `WHERE name = '${name}'` `` | 测试“参数化查询：恶意输入不会被当成 SQL 执行”失败。这就是 SQL 注入。永远用 `$1` 占位符 |
| 在事务的回调里用外面的 `db` 而不是 `tx` | 这条语句不在事务里执行，回滚时不会被撤销 |

## 讲解

- **索引为什么快**：B-tree 索引就像一本按 url 排好序的目录。没有索引时，数据库要逐行比较 2 万行（Seq Scan）；有了索引，只需要几次比较就能找到目标（Index Scan）。代价是每次写入都要同时更新索引，所以只给经常用来查询的列建索引。
- **为什么测试里要先 `ANALYZE`**：PostgreSQL 根据统计信息决定是否使用索引。表很小的时候，全表扫描反而比查索引快，所以数据库会选择 Seq Scan。这就是测试要先插入 2 万行的原因。
- **事务的 ACID**：本题主要体现的是 A（原子性）：要么全部成功，要么全部回滚。第 5 章的 `/clips/sync` 接口批量同步剪藏，用的是同样的思路。
