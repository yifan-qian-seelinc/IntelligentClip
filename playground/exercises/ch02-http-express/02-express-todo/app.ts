import type { Express } from "express"

import type { TodoStore } from "./store"

/** 业务代码里抛出这个错误，由统一的错误处理中间件转换成响应。 */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown
  ) {
    super(message)
  }
}

export type AppOptions = {
  store: TodoStore
  /** 允许跨域访问的来源，比如 "chrome-extension://abcdefg" */
  corsOrigins?: string[]
}

/**
 * 用 Express 实现完整的待办事项 REST API。这是阶段 2 的里程碑，接口约定见 ../README.md。
 * 数据读写一律通过传入的 store，不要在这里直接存数据。
 *
 * 所有错误响应的格式统一为：
 *   { "error": { "code": "VALIDATION_ERROR", "message": "...", "details": 可选 } }
 *
 * 需要实现：
 * - 手写 CORS 中间件（不要用 cors 包）：只给 corsOrigins 里的来源返回跨域响应头；OPTIONS 预检请求返回 204
 * - 用 Zod 校验请求体和查询参数（查询参数都是字符串，想想怎么转成数字和布尔值）
 * - 统一的错误处理中间件：已知错误按 ApiError 返回；未知错误返回 500 INTERNAL_ERROR，
 *   message 固定为 "Internal server error"，不能把原始错误信息和堆栈泄露给客户端
 * - 非法 JSON 请求体返回 400 INVALID_JSON（提示：express.json() 解析失败时，错误对象的 type 是 "entity.parse.failed"）
 * - 未匹配的路由返回 404 NOT_FOUND
 *
 * Express 5 会自动把 async 路由里抛出的错误交给错误处理中间件，不需要手动 try/catch。
 */
export function createApp({ store, corsOrigins = [] }: AppOptions): Express {
  throw new Error("TODO")
}
