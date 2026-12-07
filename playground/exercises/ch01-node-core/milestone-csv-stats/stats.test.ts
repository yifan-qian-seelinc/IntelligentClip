import { execFile } from "node:child_process"
import { createReadStream } from "node:fs"
import { join } from "node:path"
import { Readable } from "node:stream"
import { promisify } from "node:util"
import { describe, expect, it } from "vitest"

import { computeStats } from "./stats"

const fixture = join(import.meta.dirname, "fixtures/orders.csv")
const cli = join(import.meta.dirname, "cli.ts")
const run = promisify(execFile)

describe("里程碑：computeStats", () => {
  it("统计示例文件", async () => {
    expect(await computeStats(createReadStream(fixture))).toEqual({
      rows: 5,
      invalidRows: 2,
      totalAmount: 30,
      byCategory: {
        book: { count: 3, total: 20 },
        music: { count: 2, total: 10 }
      },
      topCategory: "book"
    })
  })

  it("只有表头时 topCategory 为 null", async () => {
    const stats = await computeStats(Readable.from(["order_id,date,category,amount,user_id\n"]))
    expect(stats).toMatchObject({ rows: 0, totalAmount: 0, topCategory: null })
  })

  it("支持 Windows 换行符", async () => {
    const stats = await computeStats(Readable.from(["h,h,h,h,h\r\n1,d,food,1.5,u\r\n2,d,food,1,u\r\n"]))
    expect(stats.byCategory.food).toEqual({ count: 2, total: 2.5 })
  })

  it("一行被拆到多个 chunk 里也能正确解析", async () => {
    const stats = await computeStats(Readable.from(["h,h,h,h,h\n1,d,fo", "od,2.2", "5,u\n"]))
    expect(stats.byCategory.food).toEqual({ count: 1, total: 2.25 })
  })

  it("能处理 20 万行而不卡死", async () => {
    function* rows() {
      yield "order_id,date,category,amount,user_id\n"
      for (let i = 0; i < 200_000; i++) yield `${i},d,c${i % 3},1,u\n`
    }
    const stats = await computeStats(Readable.from(rows()))
    expect(stats.rows).toBe(200_000)
    expect(stats.totalAmount).toBe(200_000)
  })
})

describe("里程碑：命令行", () => {
  const runCli = (...args: string[]) => run(process.execPath, ["--import", "tsx", cli, ...args])

  it("成功时输出统计并以 0 退出", async () => {
    const { stdout } = await runCli(fixture)
    expect(stdout).toMatch(/rows:\s*5/)
    expect(stdout).toMatch(/topCategory:\s*book/)
    expect(stdout).toMatch(/peak memory:\s*\d+\s*MB/)
  })

  it("没传参数时退出码 2", async () => {
    await expect(runCli()).rejects.toMatchObject({ code: 2, stderr: expect.stringMatching(/Usage/) })
  })

  it("文件不存在时退出码 1", async () => {
    await expect(runCli("nope.csv")).rejects.toMatchObject({
      code: 1,
      stderr: expect.stringMatching(/File not found/)
    })
  })
})
