# 第 2 章：HTTP 与 Express（第 4-5 周）

目标：先不用框架，看清楚后端到底在做什么；再用 Express 写出一个规范的 REST API。

| 节 | 内容 | 天 |
| --- | --- | --- |
| [2.1](./01-raw-http/README.md) | 原生 http 服务 | 1-4 |
| [2.2](./02-express-todo/README.md) | 里程碑：Express 待办事项 API | 5-11 |

每一节的 README 都写了要读哪些文档、怎么学、要做哪几道题。答案在 [answers/ch02-http-express](../../answers/ch02-http-express)。

```bash
pnpm s2              # 跑阶段 2 全部测试
pnpm s2:watch 01     # 只跑原生 http 练习，保存后自动重跑
pnpm s2:raw          # 启动 01 的原生服务，用 curl 或 Postman 手动试
pnpm s2:dev          # 启动 02 的 Express 服务，改代码后自动重启（node --watch）
```

## 每日安排（每天 1 小时）

| 天 | 内容 | 练习 |
| --- | --- | --- |
| 1 | HTTP 报文结构：请求行、请求头、请求体；常用状态码（200/201/204/400/401/403/404/405/413/500） | 用 curl -v 访问几个网站，看完整报文 |
| 2 | `node:http`：`createServer`、`req`、`res`；手动解析路径 | `01-raw-http` 的 `/health` 和 `GET /todos` |
| 3 | 读取请求体：`req` 是可读流；限制请求体大小 | `01-raw-http` 的 `POST /todos` 和 413 |
| 4 | 路由匹配与错误处理 | `01-raw-http` 完成 |
| 5 | Express 入门：路由、`req.params`、`req.query`、`req.body`；中间件的执行顺序 | 读 `02-express-todo/store.ts`，实现 `InMemoryTodoStore` |
| 6 | Zod 参数校验：`z.object`、`safeParse`、`z.coerce` | `POST /todos` 和 `GET /todos/:id` |
| 7 | 复习本周内容 | 无 |
| 8 | REST 设计：资源命名、分页、过滤；PATCH 与 PUT 的区别 | `GET /todos` 的分页和过滤 |
| 9 | 统一错误格式；错误处理中间件（4 个参数）；为什么不能把错误堆栈返回给前端 | `PATCH`、`DELETE` 和错误处理 |
| 10 | CORS 原理：同源策略、预检请求、`Access-Control-*` 响应头；浏览器插件为什么也会遇到 CORS | 手写 CORS 中间件 |
| 11 | Cookie、Session、Token 的区别（为阶段 4 的登录做准备） | 里程碑测试全部通过 |
| 12 | 用 Postman 或 Bruno 把所有接口手动调用一遍 | 无 |
| 13 | 读 `api-contract.ts`：测试是怎么写的，为什么能复用到阶段 3 | 无 |
| 14 | 阶段总结 | 无 |

## 里程碑：待办事项 REST API

所有错误响应统一为 `{ "error": { "code": "...", "message": "...", "details": 可选 } }`。

| 方法与路径 | 成功 | 失败 |
| --- | --- | --- |
| `GET /todos?done=true&page=1&pageSize=20` | 200 `{ items, total, page, pageSize }` | 400 `VALIDATION_ERROR`（page 至少为 1，pageSize 为 1-100，done 只能是 true 或 false） |
| `POST /todos`，请求体 `{ title, done? }` | 201 新建的 Todo | 400 `VALIDATION_ERROR`（title 去掉首尾空格后为 1-200 个字符）、400 `INVALID_JSON` |
| `GET /todos/:id` | 200 Todo | 404 `NOT_FOUND` |
| `PATCH /todos/:id`，请求体 `{ title?, done? }` | 200 更新后的 Todo | 400（至少要有一个字段）、404 |
| `DELETE /todos/:id` | 204 无响应体 | 404 |
| 其他路径 | | 404 `NOT_FOUND` |
| 任何未预期的异常 | | 500 `INTERNAL_ERROR`，不泄露内部信息 |

验收标准：`pnpm s2` 全部通过。

## 阅读资料

- [MDN：HTTP 概述](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Overview)、[MDN：CORS](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/CORS)
- [Node.js http 模块文档](https://nodejs.org/api/http.html)
- [Express 5 官方指南](https://expressjs.com/en/guide/routing.html)：Routing、Writing middleware、Error handling 三篇
- [Zod 文档](https://zod.dev)

## 自测问题

1. 中间件调用 `next()` 和不调用 `next()` 有什么区别？
2. 为什么 OPTIONS 预检请求要单独处理？哪些请求会触发预检？
3. 400、401、403、404、422 分别在什么情况下使用？
4. 为什么 `app.ts` 要依赖 `TodoStore` 接口，而不是直接用 `Map` 存数据？
