import request from "supertest"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { createApp } from "./app"
import type { TodoStore } from "./store"

const ORIGIN = "chrome-extension://clip-dev"

/**
 * 待办事项 API 的接口约定测试。阶段 2 用内存 store 跑，阶段 3 用 PostgreSQL store 跑同一套测试。
 * makeStore 每个测试前调用一次，要返回一个空的 store。
 */
export function describeTodoApi(name: string, makeStore: () => Promise<TodoStore>) {
  describe(name, () => {
    let store: TodoStore
    let app: ReturnType<typeof createApp>

    beforeEach(async () => {
      store = await makeStore()
      app = createApp({ store, corsOrigins: [ORIGIN] })
    })

    const createTodo = (body: object) => request(app).post("/todos").send(body)

    describe("POST /todos", () => {
      it("创建成功返回 201", async () => {
        const res = await createTodo({ title: "  learn express  " })
        expect(res.status).toBe(201)
        expect(res.body).toMatchObject({ title: "learn express", done: false })
        expect(typeof res.body.id).toBe("string")
        expect(new Date(res.body.createdAt).toString()).not.toBe("Invalid Date")
      })

      it.each([
        ["缺少 title", {}],
        ["title 为空白", { title: "   " }],
        ["title 过长", { title: "x".repeat(201) }],
        ["done 类型错误", { title: "a", done: "yes" }]
      ])("%s 返回 400 VALIDATION_ERROR", async (_label, body) => {
        const res = await createTodo(body)
        expect(res.status).toBe(400)
        expect(res.body.error.code).toBe("VALIDATION_ERROR")
        expect(res.body.error.details).toBeDefined()
      })

      it("非法 JSON 返回 400 INVALID_JSON", async () => {
        const res = await request(app).post("/todos").set("Content-Type", "application/json").send("{bad")
        expect(res.status).toBe(400)
        expect(res.body.error.code).toBe("INVALID_JSON")
      })
    })

    describe("GET /todos", () => {
      beforeEach(async () => {
        for (let i = 1; i <= 5; i++) await createTodo({ title: `t${i}`, done: i % 2 === 0 })
      })

      it("默认分页", async () => {
        const res = await request(app).get("/todos")
        expect(res.status).toBe(200)
        expect(res.body).toMatchObject({ total: 5, page: 1, pageSize: 20 })
        expect(res.body.items.map((t: { title: string }) => t.title)).toEqual(["t1", "t2", "t3", "t4", "t5"])
      })

      it("page 和 pageSize", async () => {
        const res = await request(app).get("/todos?page=2&pageSize=2")
        expect(res.body.items.map((t: { title: string }) => t.title)).toEqual(["t3", "t4"])
        expect(res.body.total).toBe(5)
      })

      it("按 done 过滤", async () => {
        const res = await request(app).get("/todos?done=true")
        expect(res.body.items.map((t: { title: string }) => t.title)).toEqual(["t2", "t4"])
        expect(res.body.total).toBe(2)
      })

      it.each(["page=0", "pageSize=101", "page=abc", "done=maybe"])("非法查询参数 %s 返回 400", async (q) => {
        const res = await request(app).get(`/todos?${q}`)
        expect(res.status).toBe(400)
        expect(res.body.error.code).toBe("VALIDATION_ERROR")
      })
    })

    describe("单个 todo", () => {
      it("GET / PATCH / DELETE 完整流程", async () => {
        const { body: todo } = await createTodo({ title: "a" })

        expect((await request(app).get(`/todos/${todo.id}`)).body).toEqual(todo)

        const patched = await request(app).patch(`/todos/${todo.id}`).send({ done: true })
        expect(patched.status).toBe(200)
        expect(patched.body).toEqual({ ...todo, done: true })

        expect((await request(app).delete(`/todos/${todo.id}`)).status).toBe(204)
        expect((await request(app).get(`/todos/${todo.id}`)).status).toBe(404)
      })

      it("PATCH 空对象返回 400", async () => {
        const { body: todo } = await createTodo({ title: "a" })
        expect((await request(app).patch(`/todos/${todo.id}`).send({})).status).toBe(400)
      })

      it("不存在的 id 返回 404 NOT_FOUND", async () => {
        const id = "00000000-0000-4000-8000-000000000000"
        for (const res of [
          await request(app).get(`/todos/${id}`),
          await request(app).patch(`/todos/${id}`).send({ done: true }),
          await request(app).delete(`/todos/${id}`)
        ]) {
          expect(res.status).toBe(404)
          expect(res.body.error.code).toBe("NOT_FOUND")
        }
      })
    })

    describe("通用行为", () => {
      it("未知路由返回 404 NOT_FOUND", async () => {
        const res = await request(app).get("/nope")
        expect(res.status).toBe(404)
        expect(res.body.error.code).toBe("NOT_FOUND")
      })

      it("CORS：允许的来源返回跨域头，预检返回 204", async () => {
        const res = await request(app).options("/todos").set("Origin", ORIGIN)
        expect(res.status).toBe(204)
        expect(res.headers["access-control-allow-origin"]).toBe(ORIGIN)
        expect(res.headers["access-control-allow-methods"]).toMatch(/PATCH/)
      })

      it("CORS：不在白名单的来源没有跨域头", async () => {
        const res = await request(app).get("/todos").set("Origin", "https://evil.example")
        expect(res.headers["access-control-allow-origin"]).toBeUndefined()
      })

      it("未知错误返回 500，且不泄露内部信息", async () => {
        vi.spyOn(store, "list").mockRejectedValue(new Error("db password is hunter2"))
        vi.spyOn(console, "error").mockImplementation(() => {})
        const res = await request(app).get("/todos")
        expect(res.status).toBe(500)
        expect(res.body).toEqual({ error: { code: "INTERNAL_ERROR", message: "Internal server error" } })
        vi.restoreAllMocks()
      })
    })
  })
}
