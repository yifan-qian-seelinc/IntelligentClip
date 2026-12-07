import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { PGlite } from "@electric-sql/pglite"

/**
 * 创建一个内存里的 PostgreSQL（PGlite），建好表并可选地导入示例数据。
 * PGlite 是编译成 WebAssembly 的真 PostgreSQL，语法和行为与正式版一致，但不用安装。
 */
export async function createDb({ seed = true } = {}): Promise<PGlite> {
  const db = await PGlite.create()
  await db.exec(await readFile(join(import.meta.dirname, "schema.sql"), "utf8"))
  if (seed) await db.exec(await readFile(join(import.meta.dirname, "seed.sql"), "utf8"))
  return db
}
