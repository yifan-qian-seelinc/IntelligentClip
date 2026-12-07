import { EventEmitter } from "node:events"
import { describe, expect, it, vi } from "vitest"

import { MiniEmitter, waitForEvent } from "./index"

describe("04 MiniEmitter", () => {
  it("on + emit 按注册顺序同步调用，并传递参数", () => {
    const e = new MiniEmitter()
    const calls: string[] = []
    e.on("msg", (a, b) => calls.push(`1:${a}${b}`)).on("msg", (a) => calls.push(`2:${a}`))
    expect(e.emit("msg", "x", "y")).toBe(true)
    expect(calls).toEqual(["1:xy", "2:x"])
  })

  it("没有监听者时 emit 返回 false", () => {
    expect(new MiniEmitter().emit("nothing")).toBe(false)
  })

  it("once 只触发一次", () => {
    const e = new MiniEmitter()
    const fn = vi.fn()
    e.once("tick", fn)
    e.emit("tick")
    e.emit("tick")
    expect(fn).toHaveBeenCalledTimes(1)
    expect(e.listenerCount("tick")).toBe(0)
  })

  it("off 能移除 on 和 once 注册的监听", () => {
    const e = new MiniEmitter()
    const a = vi.fn()
    const b = vi.fn()
    e.on("x", a).once("x", b)
    e.off("x", a).off("x", b)
    e.emit("x")
    expect(a).not.toHaveBeenCalled()
    expect(b).not.toHaveBeenCalled()
  })

  it("没有监听的 error 事件直接抛出", () => {
    const err = new Error("boom")
    expect(() => new MiniEmitter().emit("error", err)).toThrow(err)
  })
})

describe("04 waitForEvent", () => {
  it("事件发生时 resolve 第一个参数，并清理监听", async () => {
    const e = new EventEmitter()
    const p = waitForEvent(e, "ready", 1000)
    e.emit("ready", 42, "ignored")
    await expect(p).resolves.toBe(42)
    expect(e.listenerCount("ready")).toBe(0)
    expect(e.listenerCount("error")).toBe(0)
  })

  it("超时 reject", async () => {
    const e = new EventEmitter()
    await expect(waitForEvent(e, "ready", 20)).rejects.toThrow(/timeout/)
    expect(e.listenerCount("ready")).toBe(0)
  })

  it("error 事件 reject", async () => {
    const e = new EventEmitter()
    const p = waitForEvent(e, "ready", 1000)
    e.emit("error", new Error("conn refused"))
    await expect(p).rejects.toThrow("conn refused")
    expect(e.listenerCount("error")).toBe(0)
  })
})
