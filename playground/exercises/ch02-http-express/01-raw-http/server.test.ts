import type { AddressInfo } from "node:net"
import type { Server } from "node:http"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { createTodoServer } from "./server"

let server: Server
let base: string

beforeEach(async () => {
  server = createTodoServer()
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

afterEach(async () => {
  server.closeAllConnections()
  await new Promise((resolve) => server.close(resolve))
})

const post = (path: string, body: string) =>
  fetch(base + path, { method: "POST", headers: { "Content-Type": "application/json" }, body })

describe("01 原生 http 服务", () => {
  it("GET /health", async () => {
    const res = await fetch(`${base}/health`)
    expect(res.status).toBe(200)
    expect(res.headers.get("content-type")).toMatch(/application\/json/)
    expect(await res.json()).toEqual({ status: "ok" })
  })

  it("创建并查询 todo", async () => {
    const created = await post("/todos", JSON.stringify({ title: "learn http" }))
    expect(created.status).toBe(201)
    const todo = await created.json()
    expect(todo).toMatchObject({ title: "learn http", done: false })
    expect(typeof todo.id).toBe("string")

    expect(await (await fetch(`${base}/todos`)).json()).toEqual([todo])
    expect(await (await fetch(`${base}/todos/${todo.id}`)).json()).toEqual(todo)
  })

  it("查询参数不影响路由匹配", async () => {
    expect((await fetch(`${base}/todos?page=1`)).status).toBe(200)
  })

  it("不存在的 todo 返回 404", async () => {
    const res = await fetch(`${base}/todos/nope`)
    expect(res.status).toBe(404)
    expect(await res.json()).toHaveProperty("error")
  })

  it("非法 JSON 返回 400", async () => {
    const res = await post("/todos", "{bad")
    expect(res.status).toBe(400)
    expect(await res.json()).toHaveProperty("error")
  })

  it.each([{}, { title: "" }, { title: 123 }, null])("title 不合法 %j 返回 400", async (body) => {
    expect((await post("/todos", JSON.stringify(body))).status).toBe(400)
  })

  it("请求体超过 10KB 返回 413", async () => {
    const res = await post("/todos", JSON.stringify({ title: "x".repeat(20 * 1024) }))
    expect(res.status).toBe(413)
  })

  it("未知路径 404，不支持的方法 405", async () => {
    expect((await fetch(`${base}/nope`)).status).toBe(404)
    expect((await fetch(`${base}/todos`, { method: "DELETE" })).status).toBe(405)
  })
})
