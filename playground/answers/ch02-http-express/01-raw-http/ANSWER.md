# 2.1 原生 http 服务：答案

## 怎样算做对了

1. `pnpm s2 01` 全部通过。
2. 手动启动后用 curl 能看到正确的状态码和响应头：

   ```bash
   pnpm s2:raw            # 另开一个终端执行下面的命令
   curl -i localhost:3000/health
   # HTTP/1.1 200 OK
   # Content-Type: application/json; charset=utf-8
   # {"status":"ok"}

   curl -i -X POST localhost:3000/todos -H 'content-type: application/json' -d '{"title":"学 Node"}'
   # HTTP/1.1 201 Created

   curl -i -X DELETE localhost:3000/health
   # HTTP/1.1 405 Method Not Allowed
   # Allow: GET
   # {"error":"Method not allowed"}
   ```

标准答案：[server.ts](./server.ts)

## 常见错误

| 写法 | 结果 |
| --- | --- |
| 用 `req.url === "/todos"` 匹配路由 | `/todos?x=1` 匹配不上，测试“查询参数不影响路由匹配”失败。要先用 `new URL(req.url, "http://localhost")` 解析，再看 `pathname` |
| `JSON.parse` 没有 try/catch | 非法 JSON 直接让请求抛出未捕获的异常，客户端一直等不到响应 |
| 只校验 `title` 存在，没校验类型 | `{ "title": 123 }` 被接受，测试“title 不合法”失败 |
| 请求体 `null` 时访问 `body.title` | `JSON.parse("null")` 是合法的，得到 null，访问属性会抛 TypeError，最后变成 500 |
| 读完整个请求体才检查大小 | 能通过测试，但恶意客户端上传 1 GB，服务器就会先把 1 GB 读进内存。要在 `data` 事件里边读边累加，超过限制立刻停止 |
| 405 没带 `Allow` 头 | HTTP 规范要求 405 响应必须告诉客户端允许哪些方法 |
| 忘了 `res.end()` | 客户端一直挂起，直到超时 |

## 讲解

- **一个请求的完整生命周期**：TCP 连接建立，Node 解析请求行和请求头，触发 `request` 事件，把 `req`（可读流）和 `res`（可写流）交给你；请求体要你自己从 `req` 里读；你写入状态码、响应头、响应体，最后 `end()`。Express 和 NestJS 只是在这之上帮你做了路由、解析、错误处理。
- **为什么 413 之后要加 `Connection: close`**：服务器不想再读剩下的请求体了，但这些数据还在 TCP 连接里。如果保持连接复用，下一个请求会从这些残留的数据开始解析，就乱套了。所以要告诉客户端关闭这个连接。
- **把错误收拢到一个地方**：标准答案里所有出错的情况都 `throw new HttpError(...)`，在最外层统一 catch 并转换成 JSON 响应。这就是 Express 错误中间件和 NestJS 异常过滤器的原型，下一节你会看到它们怎么用。
- **为什么不在生产环境直接用原生 http**：路由匹配、参数解析、安全头、请求体限制都要自己写，写漏一个就是漏洞。但手写一遍之后，你会知道框架替你做了什么，出了问题也知道往哪里看。
