# 2.1 原生 http 服务

所属：第 2 章第 1-4 天，约 4 小时。先不用框架，看清楚一个 HTTP 服务到底要处理哪些事情。

## 读什么

1. [MDN：HTTP 概述](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Overview) 和 [HTTP 消息](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Messages)。
2. [MDN：HTTP 响应状态码](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Status)：只看 200、201、204、400、404、405、413、500。
3. [Node 入门：Anatomy of an HTTP Transaction](https://nodejs.org/en/learn/modules/anatomy-of-an-http-transaction)：**这一篇是本节的核心**，读完就知道怎么读取请求体、怎么返回错误。
4. [Node 文档：http.createServer](https://nodejs.org/api/http.html#httpcreateserveroptions-requestlistener)。

## 怎么学

1. 第 1 天：用 `curl -v https://example.com` 看一个完整的请求和响应报文，认识请求行、请求头、空行和请求体。
2. 第 2 天：实现 `/health` 和 `GET /todos`。用 `pnpm s2:raw` 启动服务，再用 curl 访问。
3. 第 3 天：实现 `POST /todos`：边读请求体边累计字节数，超过 10KB 立即返回 413。
4. 第 4 天：实现 404、405 和非法 JSON 的处理，让测试全部通过。

## 题目

| 题 | 要做的事 | 对应的测试 |
| --- | --- | --- |
| 1 | 路由和 JSON 响应 | GET /health、查询参数不影响路由匹配 |
| 2 | 创建和查询 | 创建并查询 todo、不存在的 todo 返回 404 |
| 3 | 读取和校验请求体 | 非法 JSON 返回 400、title 不合法返回 400 |
| 4 | 限制请求体大小 | 请求体超过 10KB 返回 413 |
| 5 | 405 | 未知路径 404，不支持的方法 405 |

## 做完之后

对照 [答案](../../../answers/ch02-http-express/01-raw-http/ANSWER.md)。写完原生版本再学 Express，你会明白框架帮你省掉了哪些事情。
