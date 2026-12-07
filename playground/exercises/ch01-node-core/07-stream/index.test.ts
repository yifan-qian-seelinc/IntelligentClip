import { mkdtemp, readFile, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Readable } from "node:stream"
import { pipeline } from "node:stream/promises"
import { describe, expect, it } from "vitest"

import { copyWithProgress, countLines, createUpperCaseTransform } from "./index"

describe("07 countLines", () => {
  it("chunk 边界落在行中间时也能正确计数", async () => {
    expect(await countLines(Readable.from(["ab", "c\nde", "f\n", "\ng"]))).toBe(4)
  })

  it("以换行结尾时不多算一行", async () => {
    expect(await countLines(Readable.from(["a\nb\n"]))).toBe(2)
  })

  it("空流是 0 行", async () => {
    expect(await countLines(Readable.from([]))).toBe(0)
  })

  it("支持 Buffer chunk", async () => {
    expect(await countLines(Readable.from([Buffer.from("x\ny")]))).toBe(2)
  })
})

describe("07 createUpperCaseTransform", () => {
  it("把文本转成大写", async () => {
    let out = ""
    await pipeline(Readable.from(["hello ", "node"]), createUpperCaseTransform(), async (source) => {
      for await (const chunk of source) out += chunk.toString()
    })
    expect(out).toBe("HELLO NODE")
  })
})

describe("07 copyWithProgress", () => {
  it("复制文件并报告累计字节数", async () => {
    const dir = await mkdtemp(join(tmpdir(), "s1-stream-"))
    const src = join(dir, "src.bin")
    const dest = join(dir, "dest.bin")
    const content = "x".repeat(200_000)
    await writeFile(src, content)
    const progress: number[] = []
    await copyWithProgress(src, dest, (b) => progress.push(b))
    expect(await readFile(dest, "utf8")).toBe(content)
    expect(progress.length).toBeGreaterThan(1)
    expect(progress.at(-1)).toBe(200_000)
    expect([...progress].sort((a, b) => a - b)).toEqual(progress)
  })

  it("源文件不存在时 reject", async () => {
    const dir = await mkdtemp(join(tmpdir(), "s1-stream-"))
    await expect(copyWithProgress(join(dir, "nope"), join(dir, "out"), () => {})).rejects.toMatchObject({
      code: "ENOENT"
    })
  })
})
