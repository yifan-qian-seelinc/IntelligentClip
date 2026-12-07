import { mkdtemp, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

import { getDirname, isEsmPackage, loadLegacyConfig } from "./index"

describe("01 模块系统", () => {
  it("getDirname 把 file URL 转成目录路径", () => {
    expect(getDirname("file:///a/b/c.ts")).toBe("/a/b")
    expect(getDirname(import.meta.url)).toBe(import.meta.dirname)
  })

  it("loadLegacyConfig 能在 ESM 中加载 CommonJS 文件", () => {
    expect(loadLegacyConfig()).toEqual({ name: "clip", version: 1 })
  })

  it("isEsmPackage 根据 type 字段判断", async () => {
    const dir = await mkdtemp(join(tmpdir(), "s1-modules-"))
    const esm = join(dir, "esm.json")
    const cjs = join(dir, "cjs.json")
    await writeFile(esm, JSON.stringify({ name: "a", type: "module" }))
    await writeFile(cjs, JSON.stringify({ name: "b" }))
    expect(await isEsmPackage(esm)).toBe(true)
    expect(await isEsmPackage(cjs)).toBe(false)
  })
})
