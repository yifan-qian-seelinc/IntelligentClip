import type { PGlite } from "@electric-sql/pglite"

/**
 * 合并标签：把所有打了 from 标签的剪藏改为打 to 标签，然后删除 from 标签。
 * - 同一条剪藏如果已经同时有 from 和 to，合并后只能有一条 to（不能违反主键）
 * - from 或 to 不存在时抛出 Error（错误信息里包含不存在的标签名），并且数据库不能有任何改动
 * - 整个过程必须在一个事务里完成：要么全部成功，要么全部不生效
 * - 必须用参数化查询（$1、$2），不能把 from / to 直接拼进 SQL 字符串，否则会被 SQL 注入
 *
 * 提示：db.transaction(async (tx) => { ... }) 里抛错会自动回滚；
 * tx.query(sql, [参数1, 参数2]) 执行参数化查询，结果在 .rows 里；
 * INSERT ... SELECT ... ON CONFLICT DO NOTHING 可以一条语句完成"复制且去重"。
 */
export async function mergeTags(db: PGlite, from: string, to: string): Promise<void> {
  throw new Error("TODO")
}
