import type { Server } from "node:http"

/**
 * 只用 node:http（不用任何框架）实现一个最小的待办事项服务，数据存在内存里。
 *
 * 接口：
 * - GET  /health      -> 200 {"status":"ok"}
 * - GET  /todos       -> 200 Todo[]
 * - POST /todos       -> 请求体 {"title": "非空字符串"}，返回 201 和新建的 Todo（done 默认 false，id 用 randomUUID）
 * - GET  /todos/:id   -> 200 Todo；不存在则 404
 *
 * Todo 的结构：{ id: string, title: string, done: boolean }
 *
 * 错误处理（响应体统一为 {"error": "说明文字"}，Content-Type 为 application/json）：
 * - 请求体不是合法 JSON           -> 400
 * - title 缺失、不是字符串或为空  -> 400
 * - 请求体超过 10KB               -> 413（边读边计数，超了立即报错，不要等读完）
 * - 路径不存在                    -> 404
 * - 路径存在但方法不支持（如 DELETE /todos） -> 405
 *
 * 提示：
 * - 用 node:http 的 createServer；req 本身就是一个可读流
 * - req.url 可能带查询参数，用 new URL(req.url, "http://localhost") 解析出 pathname
 * - 处理函数里出错要自己 catch 并返回响应，否则请求会一直挂着
 */
export function createTodoServer(): Server {
  throw new Error("TODO")
}

// 直接运行本文件时启动服务：pnpm s2:raw，然后用 curl 或 Postman 访问 http://localhost:3000
if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT ?? 3000)
  createTodoServer().listen(port, () => console.log(`listening on http://localhost:${port}`))
}
