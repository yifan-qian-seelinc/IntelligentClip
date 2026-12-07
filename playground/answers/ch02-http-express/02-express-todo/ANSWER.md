# 2.2 里程碑：Express 待办事项 API：答案

## 怎样算做对了

1. `pnpm s2 02` 全部通过。这套测试定义在 `api-contract.ts` 里，第 3 章换成 PostgreSQL 之后会原样再跑一遍，所以现在写对了，下一章只需要换存储层。
2. 错误响应的格式统一，客户端只需要看 `error.code` 就能区分错误类型：

   ```bash
   pnpm s2:dev            # 另开一个终端执行下面的命令
   curl -s 'localhost:3000/todos?page=0'
   # {"error":{"code":"VALIDATION_ERROR","message":"请求参数不合法","details":[{"path":"page","message":"Too small: expected number to be >=1"}]}}

   curl -s -X POST localhost:3000/todos -H 'content-type: application/json' -d '{bad'
   # {"error":{"code":"INVALID_JSON","message":"请求体不是合法的 JSON"}}
   ```

   `message` 的文字可以和标准答案不一样，测试只检查 `code`。

3. 未知错误的响应里**没有**堆栈和原始的错误信息，只有 `INTERNAL_ERROR`；原始错误打印在服务器日志里。

标准答案：[app.ts](./app.ts)、[store.ts](./store.ts)

## 常见错误

| 写法 | 结果 |
| --- | --- |
| 查询参数直接 `Number(req.query.page)` | `page=abc` 得到 NaN，接着算出 NaN 的 offset，返回空列表而不是 400 |
| `done` 用 `z.coerce.boolean()` | `Boolean("false")` 是 true，测试“按 done 过滤”失败。要用 `z.enum(["true", "false"])` 再转换 |
| PATCH 的 schema 所有字段都是 optional，但没有限制至少一个 | 空对象被接受，测试“PATCH 空对象返回 400”失败 |
| 错误中间件只写了 3 个参数 `(err, req, res)` | Express 靠参数个数识别错误中间件，必须写满 4 个参数 `(err, req, res, next)`，否则会被当成普通中间件 |
| 错误中间件注册在路由前面 | 它只能接收到在它之前注册的中间件抛出的错误，必须放在最后 |
| 用 `res.status(500).json({ message: err.message })` | 测试“未知错误返回 500，且不泄露内部信息”失败。数据库连接串、文件路径都可能出现在错误信息里 |
| 判断非法 JSON 用 `err instanceof SyntaxError` | 你自己代码里的 SyntaxError 也会被当成 400。标准答案判断的是 body-parser 设置的 `err.type === "entity.parse.failed"` |
| store 直接返回内部对象 | 调用方修改了返回值，存储里的数据也跟着变了。标准答案每次都返回副本 |
| CORS 白名单用 `origin.includes("localhost")` | `http://localhost.evil.com` 也能通过 |

## 讲解

- **为什么要校验输入**：TypeScript 的类型只在编译时存在，运行时 `req.body` 可以是任何东西。Zod 的 schema 同时完成两件事：运行时检查，以及推导出 TypeScript 类型，保证类型和校验规则永远一致。第 4 章的 class-validator 做的是同一件事，只是写法换成了装饰器。
- **Express 5 的异步错误处理**：Express 5 里 async 路由抛出的错误会自动交给错误中间件。Express 4 不会，必须手动 `try/catch` 再 `next(err)`，不然请求会一直挂着。网上的老教程大多是 Express 4 的写法，看到 `express-async-errors` 这个包就说明是旧写法。
- **为什么要分 store 和 app**：路由只关心 HTTP（解析参数、返回状态码），store 只关心数据。它们之间用 `TodoStore` 接口连接。这就是“依赖倒置”：第 3 章把 `InMemoryTodoStore` 换成 `PrismaTodoStore`，路由一行都不用改。NestJS 的 Service 和 Controller 就是这个思路。
- **CORS 的本质**：CORS 是**浏览器**的安全机制，服务器只是通过响应头告诉浏览器“允许哪些网站读取响应”。curl 和后端之间的调用不受影响，所以 CORS 不能代替身份认证。
