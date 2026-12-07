# 2.2 里程碑：Express 待办事项 API

所属：第 2 章第 5-11 天，约 7 小时。接口约定见 [第 2 章 README](../README.md) 里的表格。

## 读什么

1. [Express 指南：Routing](https://expressjs.com/en/guide/routing.html)、[Writing middleware](https://expressjs.com/en/guide/writing-middleware.html)、[Using middleware](https://expressjs.com/en/guide/using-middleware.html)、[Error handling](https://expressjs.com/en/guide/error-handling.html)。
2. [Express 5 迁移指南](https://expressjs.com/en/guide/migrating-5.html)：只看 "Rejected promises handled by middleware" 这一条。
3. [Zod 文档](https://zod.dev/basics)：读 Basic usage、Handling errors，以及 [Coercion](https://zod.dev/api#coercion)。
4. [MDN：跨源资源共享（CORS）](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/CORS)：重点读“简单请求”和“预检请求”。
5. [MDN：PATCH](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Methods/PATCH) 和 [PUT](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Methods/PUT)。

## 怎么学

1. 第 5 天：先写 `store.ts` 里的 `InMemoryTodoStore`，它不依赖 Express，最简单。
2. 第 6 天：搭好 `createApp` 的骨架，实现 `POST /todos` 和 `GET /todos/:id`，用 Zod 校验请求体。
3. 第 8 天：实现分页和过滤。查询参数都是字符串，`done=false` 会被 `z.coerce.boolean()` 转成 `true`，想想为什么，以及该怎么处理。
4. 第 9 天：实现 PATCH、DELETE，以及统一的错误处理中间件。
5. 第 10 天：手写 CORS 中间件。
6. 第 11 天：让所有测试通过。测试在 `api-contract.ts` 里，第 3 章会用同一套测试检查你的数据库版本。

## 题目

| 题 | 要做的事 | 对应的测试（在 api-contract.ts 里） |
| --- | --- | --- |
| 1 | `InMemoryTodoStore` | 所有测试都依赖它 |
| 2 | 创建和校验 | POST /todos 下的所有测试 |
| 3 | 分页和过滤 | GET /todos 下的所有测试 |
| 4 | 单个 todo 的增删改查 | “单个 todo”下的所有测试 |
| 5 | 404、CORS、500 | “通用行为”下的所有测试 |

## 做完之后

对照 [答案](../../../answers/ch02-http-express/02-express-todo/ANSWER.md)。
