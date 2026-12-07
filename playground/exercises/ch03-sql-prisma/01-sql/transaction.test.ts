import type { PGlite } from "@electric-sql/pglite"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { createDb } from "./db"
import { mergeTags } from "./transaction"

let db: PGlite

beforeEach(async () => {
  db = await createDb()
})

afterEach(async () => {
  await db.close()
})

const clipIdsWithTag = async (name: string) =>
  (
    await db.query<{ clip_id: number }>(
      `SELECT ct.clip_id FROM clip_tags ct JOIN tags t ON t.id = ct.tag_id WHERE t.name = $1 ORDER BY ct.clip_id`,
      [name]
    )
  ).rows.map((r) => r.clip_id)

const tagNames = async () =>
  (await db.query<{ name: string }>(`SELECT name FROM tags ORDER BY id`)).rows.map((r) => r.name)

describe("01 事务：mergeTags", () => {
  it("合并后去重，并删除原标签", async () => {
    await mergeTags(db, "ai", "nodejs")
    expect(await clipIdsWithTag("nodejs")).toEqual([1, 4, 5, 6, 8, 10, 12])
    expect(await tagNames()).toEqual(["nodejs", "react", "database", "unused"])
  })

  it("目标标签不存在时抛错，且数据不变", async () => {
    await expect(mergeTags(db, "ai", "nope")).rejects.toThrow(/nope/)
    expect(await clipIdsWithTag("ai")).toEqual([5, 10, 12])
    expect(await tagNames()).toEqual(["nodejs", "react", "database", "ai", "unused"])
  })

  it("源标签不存在时抛错", async () => {
    await expect(mergeTags(db, "nope", "ai")).rejects.toThrow(/nope/)
  })

  it("中途失败会整体回滚", async () => {
    await db.exec(`
      CREATE FUNCTION forbid_delete() RETURNS trigger AS $$
      BEGIN RAISE EXCEPTION 'delete forbidden'; END;
      $$ LANGUAGE plpgsql;
      CREATE TRIGGER no_delete BEFORE DELETE ON tags FOR EACH ROW EXECUTE FUNCTION forbid_delete();
    `)
    await expect(mergeTags(db, "ai", "nodejs")).rejects.toThrow(/delete forbidden/)
    expect(await clipIdsWithTag("nodejs")).toEqual([1, 4, 6, 8, 10])
  })

  it("参数化查询：恶意输入不会被当成 SQL 执行", async () => {
    const evil = "x'; DROP TABLE tags; --"
    await expect(mergeTags(db, evil, "ai")).rejects.toThrow(evil)
    expect(await tagNames()).toHaveLength(5)
  })
})
