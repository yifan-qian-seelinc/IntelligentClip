import { mkdir, mkdtemp, readdir, readFile, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { beforeEach, describe, expect, it } from "vitest"

import { listFilesRecursive, readJsonOrDefault, safeJoin, writeFileAtomic } from "./index"

let dir: string

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "s1-fs-"))
})

describe("02 fs 与 path", () => {
  it("listFilesRecursive 递归查找并排序", async () => {
    await mkdir(join(dir, "notes/2026"), { recursive: true })
    await writeFile(join(dir, "b.md"), "")
    await writeFile(join(dir, "a.txt"), "")
    await writeFile(join(dir, "notes/x.md"), "")
    await writeFile(join(dir, "notes/2026/a.md"), "")
    expect(await listFilesRecursive(dir, ".md")).toEqual(["b.md", "notes/2026/a.md", "notes/x.md"])
  })

  it("safeJoin 允许正常路径", () => {
    expect(safeJoin("/srv/uploads", "a/b.png")).toBe(resolve("/srv/uploads/a/b.png"))
  })

  it("safeJoin 拒绝路径穿越", () => {
    for (const evil of ["../../etc/passwd", "/etc/passwd", "../uploads-evil/x"]) {
      expect(() => safeJoin("/srv/uploads", evil)).toThrow()
      expect(() => safeJoin("/srv/uploads", evil)).not.toThrow("TODO")
    }
  })

  it("readJsonOrDefault 文件不存在时返回默认值", async () => {
    expect(await readJsonOrDefault(join(dir, "nope.json"), { a: 1 })).toEqual({ a: 1 })
  })

  it("readJsonOrDefault 正常读取", async () => {
    await writeFile(join(dir, "ok.json"), '{"a":2}')
    expect(await readJsonOrDefault(join(dir, "ok.json"), { a: 1 })).toEqual({ a: 2 })
  })

  it("readJsonOrDefault 不吞掉 JSON 格式错误", async () => {
    await writeFile(join(dir, "bad.json"), "{not json")
    await expect(readJsonOrDefault(join(dir, "bad.json"), {})).rejects.toBeInstanceOf(SyntaxError)
  })

  it("writeFileAtomic 自动建目录，且不留临时文件", async () => {
    const target = join(dir, "deep/nested/out.txt")
    await writeFileAtomic(target, "hello")
    expect(await readFile(target, "utf8")).toBe("hello")
    expect(await readdir(join(dir, "deep/nested"))).toEqual(["out.txt"])
  })
})
