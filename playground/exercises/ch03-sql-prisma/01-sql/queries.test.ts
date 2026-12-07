import type { PGlite } from "@electric-sql/pglite"
import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { createDb } from "./db"
import { createUrlIndexSql, queries } from "./queries"

const expected: Record<string, Record<string, unknown>[]> = {
  q01: [
    { title: "NestJS Crash Course", url: "https://youtube.com/watch?v=n1" },
    { title: "Bilibili: Node streams", url: "https://bilibili.com/video/BV1" },
    { title: "Vector search in Postgres", url: "https://a.dev/vector" }
  ],
  q02: [
    { id: 1, title: "Node.js Event Loop Explained" },
    { id: 6, title: "Bilibili: Node streams" },
    { id: 8, title: "Understanding node:stream" },
    { id: 10, title: "LLM Agents with Node" }
  ],
  q03: [
    { kind: "article", clip_count: 7 },
    { kind: "video", clip_count: 3 },
    { kind: "screenshot", clip_count: 2 }
  ],
  q04: [
    { title: "Node.js Event Loop Explained", author: "Alice" },
    { title: "React Server Components", author: "Alice" },
    { title: "Intro to PostgreSQL Indexes", author: "Bob" },
    { title: "NestJS Crash Course", author: "Alice" },
    { title: "Prompt Engineering Basics", author: "Carol" }
  ],
  q05: [
    { name: "Alice", clip_count: 5 },
    { name: "Bob", clip_count: 4 },
    { name: "Carol", clip_count: 3 },
    { name: "Dave", clip_count: 0 }
  ],
  q06: [
    { title: "Bilibili: Node streams" },
    { title: "LLM Agents with Node" },
    { title: "NestJS Crash Course" },
    { title: "Node.js Event Loop Explained" },
    { title: "Understanding node:stream" }
  ],
  q07: [{ name: "Alice" }, { name: "Bob" }],
  q08: [{ id: 9 }, { id: 8 }, { id: 7 }],
  q09: [
    { name: "Alice", title: "Vector search in Postgres" },
    { name: "Bob", title: "Query plan screenshot" },
    { name: "Carol", title: "LLM Agents with Node" }
  ],
  q10: [{ name: "unused" }],
  q11: [
    { name: "Bob", avg_words: 3000 },
    { name: "Carol", avg_words: 2350 },
    { name: "Alice", avg_words: 2267 }
  ]
}

// count(*) 在 PostgreSQL 里是 bigint，这里统一转成 number，免得你为类型问题分心
const normalize = (rows: Record<string, unknown>[]) =>
  rows.map((row) =>
    Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typeof v === "bigint" ? Number(v) : v]))
  )

describe("01 SQL 查询", () => {
  let db: PGlite

  beforeAll(async () => {
    db = await createDb()
  })

  afterAll(async () => {
    await db.close()
  })

  for (const [name, rows] of Object.entries(expected)) {
    it(name, async () => {
      const sql = queries[name]
      expect(sql?.trim(), `queries.ts 里的 ${name} 还没写`).toBeTruthy()
      const result = await db.query<Record<string, unknown>>(sql)
      expect(normalize(result.rows)).toEqual(rows)
    })
  }
})

describe("01 索引", () => {
  it("按 url 查询走索引", async () => {
    expect(createUrlIndexSql.trim(), "createUrlIndexSql 还没写").toBeTruthy()
    const db = await createDb({ seed: false })
    await db.exec(`
      INSERT INTO users (email, name) VALUES ('load@example.com', 'Load');
      INSERT INTO clips (user_id, title, url, kind)
      SELECT 1, 'clip ' || i, 'https://x.dev/' || i, 'article' FROM generate_series(1, 20000) AS i;
      ANALYZE clips;
    `)
    const explain = async () =>
      (await db.query<{ "QUERY PLAN": string }>(`EXPLAIN SELECT id FROM clips WHERE url = 'https://x.dev/12345'`)).rows
        .map((r) => r["QUERY PLAN"])
        .join("\n")

    expect(await explain()).toMatch(/Seq Scan/)
    await db.exec(createUrlIndexSql)
    await db.exec("ANALYZE clips")
    expect(await explain()).toMatch(/Index/)
    await db.close()
  })
})
