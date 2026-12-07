import { describe, expect, it, vi } from "vitest"

import { mapLimit, retry, sleep, TimeoutError, withTimeout } from "./index"

describe("06 withTimeout", () => {
  it("promise 按时完成就返回结果", async () => {
    await expect(withTimeout(sleep(10).then(() => "ok"), 200)).resolves.toBe("ok")
  })

  it("超时以 TimeoutError reject", async () => {
    await expect(withTimeout(sleep(200), 20)).rejects.toBeInstanceOf(TimeoutError)
  })

  it("先完成时会清掉定时器", async () => {
    const spy = vi.spyOn(globalThis, "clearTimeout")
    await withTimeout(Promise.resolve(1), 1000)
    expect(spy).toHaveBeenCalled()
    spy.mockRestore()
  })
})

describe("06 retry", () => {
  it("失败后重试，直到成功", async () => {
    const fn = vi.fn(async (attempt: number) => {
      if (attempt < 3) throw new Error(`fail ${attempt}`)
      return "done"
    })
    await expect(retry(fn, { retries: 3, delayMs: 1 })).resolves.toBe("done")
    expect(fn).toHaveBeenCalledTimes(3)
  })

  it("全部失败时抛出最后一次的错误", async () => {
    const fn = vi.fn(async (attempt: number) => {
      throw new Error(`fail ${attempt}`)
    })
    await expect(retry(fn, { retries: 2, delayMs: 1 })).rejects.toThrow("fail 3")
    expect(fn).toHaveBeenCalledTimes(3)
  })

  it("两次尝试之间会等待 delayMs", async () => {
    const start = Date.now()
    await retry(
      async (attempt) => {
        if (attempt === 1) throw new Error("x")
      },
      { retries: 1, delayMs: 50 }
    )
    expect(Date.now() - start).toBeGreaterThanOrEqual(45)
  })
})

describe("06 mapLimit", () => {
  it("结果顺序与输入一致", async () => {
    const result = await mapLimit([30, 10, 20], 2, async (ms, i) => {
      await sleep(ms)
      return i * 10
    })
    expect(result).toEqual([0, 10, 20])
  })

  it("同时进行的任务数不超过 limit", async () => {
    let running = 0
    let peak = 0
    await mapLimit(Array.from({ length: 10 }, (_, i) => i), 3, async () => {
      running++
      peak = Math.max(peak, running)
      await sleep(10)
      running--
    })
    expect(peak).toBe(3)
  })

  it("任一失败则整体 reject", async () => {
    await expect(
      mapLimit([1, 2, 3], 2, async (n) => {
        if (n === 2) throw new Error("bad 2")
        return n
      })
    ).rejects.toThrow("bad 2")
  })

  it("空数组直接返回空数组", async () => {
    await expect(mapLimit([], 5, async () => 1)).resolves.toEqual([])
  })
})
