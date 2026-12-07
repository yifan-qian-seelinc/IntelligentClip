// 每道题写一条 SQL，表结构见 schema.sql，数据见 seed.sql。
// 列名和排序要和题目要求一致，测试会逐行比较结果。
// 写之前可以先在 Prisma Studio 或任意 PostgreSQL 客户端里试跑。

export const queries: Record<string, string> = {
  // q01 基础查询：所有 video 类型的剪藏，返回 title, url，按 created_at 从早到晚
  q01: ``,

  // q02 模糊匹配：标题包含 "node"（不区分大小写）的剪藏，返回 id, title，按 id 升序
  q02: ``,

  // q03 分组统计：每种 kind 有多少条剪藏，返回 kind, clip_count，按 clip_count 降序
  q03: ``,

  // q04 内连接：前 5 条剪藏（按 id 升序）的标题和作者名，返回 title, author
  q04: ``,

  // q05 左连接：每个用户的剪藏数量（没有剪藏的用户也要列出来，数量为 0），
  //     返回 name, clip_count，按 clip_count 降序、name 升序
  q05: ``,

  // q06 多对多：打了 nodejs 标签的剪藏标题，返回 title，按 title 升序
  q06: ``,

  // q07 HAVING：剪藏数量超过 3 条的用户，返回 name，按 name 升序
  q07: ``,

  // q08 分页：按 created_at 从新到旧排序，每页 3 条，返回第 2 页的 id
  q08: ``,

  // q09 每组取最新：每个用户最新的一条剪藏（没有剪藏的用户不出现），返回 name, title，按 name 升序
  //     提示：可以用 DISTINCT ON、窗口函数 row_number() 或子查询，建议三种都试试
  q09: ``,

  // q10 NOT EXISTS：没有被任何剪藏使用过的标签，返回 name
  q10: ``,

  // q11 NULL 与聚合：每个用户 article 类型剪藏的平均字数（四舍五入为整数，忽略 word_count 为 NULL 的行），
  //     返回 name, avg_words，按 avg_words 降序
  q11: ``
}

// 索引：插件经常按 url 查重（同一个网页是否已经剪藏过）。
// 写一条 CREATE INDEX 语句，让 "SELECT id FROM clips WHERE url = ..." 走索引而不是全表扫描。
export const createUrlIndexSql = ``
