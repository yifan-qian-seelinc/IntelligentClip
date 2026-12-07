import type { PGlite, Transaction } from "@electric-sql/pglite"

async function findTagId(tx: Transaction, name: string): Promise<number> {
  const { rows } = await tx.query<{ id: number }>(`SELECT id FROM tags WHERE name = $1`, [name])
  if (rows.length === 0) throw new Error(`Tag not found: ${name}`)
  return rows[0].id
}

export async function mergeTags(db: PGlite, from: string, to: string): Promise<void> {
  if (from === to) throw new Error("from and to must be different tags")
  await db.transaction(async (tx) => {
    const fromId = await findTagId(tx, from)
    const toId = await findTagId(tx, to)

    // 把打了 from 的剪藏复制一份打上 to；已经有 to 的剪藏会触发主键冲突，直接跳过
    await tx.query(
      `INSERT INTO clip_tags (clip_id, tag_id)
       SELECT clip_id, $2 FROM clip_tags WHERE tag_id = $1
       ON CONFLICT DO NOTHING`,
      [fromId, toId]
    )
    // clip_tags 的外键是 ON DELETE CASCADE，删掉标签会顺带删掉它在 clip_tags 里的记录
    await tx.query(`DELETE FROM tags WHERE id = $1`, [fromId])
  })
}
