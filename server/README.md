# IntelligentClip 后端（第 5 章，第 13-19 周）

给浏览器插件 `clip/` 补上后端。每一周解决插件现在的一个真实问题，对应一组 e2e 验收测试。

**你要写的是 `src/` 和 `prisma/schema.prisma`**，`test/` 里的测试是验收标准，不要修改。

每一周都写了“读什么”。答案在 [playground/answers/ch05-server](../playground/answers/ch05-server/ANSWER.md)，里面有每周的判定标准和完整的参考实现。

## 开始之前

```bash
cd server
nvm use            # Node 24
pnpm install       # 第一次会下载并编译一个 Redis 给测试用，需要一两分钟
pnpm test:e2e      # 一开始 33 个测试全部失败，这是正常的
```

### 测试是怎么跑起来的

`pnpm test:e2e` **不需要 Docker，也不需要你手动启动数据库**：

- `test/global-setup.ts` 会在内存里启动一个 PostgreSQL（PGlite）和一个 Redis，然后执行 `prisma/migrations` 里的迁移，测试结束后全部销毁。
- 大模型和飞书接口由 `test/mocks/` 里的模拟服务代替。应用通过 `OPENAI_BASE_URL` 和 `FEISHU_BASE_URL` 找到它们，所以**这两个地址必须从配置读取，不能写死**。
- 测试用的环境变量写在 `vitest.config.e2e.ts` 里，可以看看。

只跑某一周的测试：`pnpm test:e2e test/02`。边写边跑：`pnpm test:e2e:watch test/02`。

### 本地开发时怎么跑起服务

```bash
cp .env.example .env     # 填上你自己的大模型 API Key
pnpm infra               # 有 Docker：启动 PostgreSQL 和 Redis
pnpm infra:lite          # 没有 Docker：用 PGlite + 内置 Redis 代替（另开一个终端执行，Ctrl+C 停止）
pnpm db:migrate --name init
pnpm start:dev
```

## 统一约定

- 错误格式和阶段 4 一样：`{ "error": { "code", "message", "details"? } }`。这一阶段新增 3 个 code：
  - 429 对应 `RATE_LIMITED`
  - 502 对应 `AI_UPSTREAM_ERROR`
  - 400 对应 `FEISHU_NOT_CONFIGURED`
  
  因为同一个状态码可能对应不同的 code，你需要设计一个能自带 code 的异常类。
- 除了 `/health`、`/auth/register`、`/auth/login`，所有接口都要登录。
- 用户只能看到自己的数据，访问别人的资源一律返回 404，不要返回 403，以免泄露“这条数据存在”。

## 第 13 周：项目骨架（做 AI 代理之前必须先有登录）

读什么：回顾第 4 章的答案；NestJS 文档 Techniques 下的 [Configuration](https://docs.nestjs.com/techniques/configuration)；Recipes 下的 [Health checks (Terminus)](https://docs.nestjs.com/recipes/terminus)（了解即可，本周手写也行）；[ioredis README](https://github.com/redis/ioredis#basic-usage) 的 Basic usage；NestJS 文档 Fundamentals 下的 [Custom providers](https://docs.nestjs.com/fundamentals/custom-providers) 中的 `useFactory` 一节。

测试：`test/01-foundation.e2e-spec.ts`

**插件现在的问题**：

- 插件直接在浏览器里调用大模型，见 [clip/src/utils/llm.ts](../clip/src/utils/llm.ts)，里面用了 `dangerouslyAllowBrowser: true`。
- API Key 保存在浏览器里，见 [clip/src/lib/atoms/openai.ts](../clip/src/lib/atoms/openai.ts)。
- [clip/src/background/ports/chat.ts](../clip/src/background/ports/chat.ts) 甚至把 Key 的前 10 位打印到了控制台。
- 结论：任何安装了插件的人都能拿到你的 Key。

如果 AI 接口不需要登录，任何人都能用你的 Key 免费调用大模型，所以先把登录搬过来。

任务：

1. 把阶段 4 写好的代码搬过来：
   - 全局异常过滤器、ValidationPipe
   - Prisma 服务
   - 注册、登录、`/auth/me`
   - User 模型：`prisma/schema.prisma` 里写了表名和列名的要求
2. 写 `GET /health`，返回 `{ status: 'ok', checks: { database: 'up', redis: 'up' } }`。需要真的去查数据库（`SELECT 1`）和 Redis（`PING`）。
   - 想一想：Redis 连接应该在哪里创建，怎么注入到需要它的地方，应用关闭时怎么断开？
3. 用 `@nestjs/config` 读取配置。

## 第 14 周：AI 代理（下）：SSE 流式转发

读什么：[MDN：使用服务器发送事件](https://developer.mozilla.org/zh-CN/docs/Web/API/Server-sent_events/Using_server-sent_events) 中的“事件流格式”一节；[OpenAI Node SDK：Streaming responses](https://github.com/openai/openai-node#streaming-responses)；NestJS 文档 Techniques 下的 [Server-Sent Events](https://docs.nestjs.com/techniques/server-sent-events)；Overview 下 Controllers 页面的 "Library-specific approach"（`@Res()` 的用法和代价）。

测试：`test/02-ai-proxy.e2e-spec.ts`

接口：`POST /ai/chat`

```jsonc
// 请求
{
  "model": "test-model",            // 可选，不传用 AI_MODELS 里的第一个；不在列表里返回 400
  "messages": [{ "role": "user", "content": "..." }],   // role 只能是 user 或 assistant
  "clip": { "title": "...", "url": "...", "content": "..." }  // 可选，当前剪藏的内容
}
```

```text
// 响应：Content-Type: text/event-stream
data: {"delta":"你好"}

data: {"delta":"，这是"}

data: {"done":true}

```

任务：

1. 用 `openai` 这个 npm 包请求大模型：`baseURL` 用 `OPENAI_BASE_URL`，`apiKey` 用 `OPENAI_API_KEY`，打开 `stream: true`。
2. 有 `clip` 时，在 messages 最前面加一条 `system` 消息，把剪藏的标题和内容放进去。这部分逻辑现在在插件的 [chat.ts](../clip/src/background/ports/chat.ts) 里，可以参考。
   - 想一想：为什么不允许客户端自己传 `system` 消息？
3. 收到一段就往外写一段，不能攒齐了再发。测试会卡住上游来检查这一点。
4. 上游出错时返回 502。
   - 注意：OpenAI 的错误信息里可能带着 Key，不能原样返回给客户端。
   - 想一想：502 必须在开始写 SSE 之前判断，为什么？
5. 进阶（没有测试）：客户端断开连接时（`res.on('close')`），取消对上游的请求，不然还会继续花钱。

提示：

- 用 `@Res()` 拿到 Express 的 response 自己写；也可以用 Nest 的 `@Sse()`，但它只支持 GET 请求。
- 每个事件的格式是 `data: <JSON>\n\n`。

## 第 15 周：插件接入登录和 AI 代理（改 `clip/`，没有自动化测试）

读什么：[Chrome 扩展文档：chrome.storage](https://developer.chrome.com/docs/extensions/reference/api/storage)；[Chrome 扩展文档：跨源网络请求](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests)；[MDN：使用可读流](https://developer.mozilla.org/zh-CN/docs/Web/API/Streams_API/Using_readable_streams)，读取 `fetch` 返回的 SSE 时会用到；[Plasmo 文档：Messaging](https://docs.plasmo.com/framework/messaging)。

这一周改的是插件，用手动验收清单检查。

1. 插件的设置页加登录表单：
   - 调用 `/auth/login`，把 token 存进 `chrome.storage.local`。
   - 想一想：存在这里安全吗？和 Web 应用把 token 存在 localStorage 相比有什么不同？
2. 改 [chat.ts](../clip/src/background/ports/chat.ts)：不再调用 `createLlm`，改成带着 token 用 `fetch` 请求 `POST /ai/chat`，读取 SSE 流后按原来的格式转发给前端：
   - 前端现在期望 `{ message: 累积的全文, isEnd }`，所以要自己把每段 delta 累加起来。
3. 删除插件里所有 API Key 相关的代码和存储：`atoms/openai.ts`、`api-config-store.ts`、打印 Key 的日志。
4. 401 时提示用户重新登录。
5. 插件已经有 `<all_urls>` 的 host_permissions，所以后台脚本请求 `http://localhost:3000` 不会遇到跨域问题。
   - 想一想：如果改成在 content script 里发请求，会怎么样？

验收：

- 登录后，在插件里和视频对话能看到逐字输出。
- 全局搜索插件代码，找不到 `dangerouslyAllowBrowser` 和 `openAIKey`。

## 第 16 周：剪藏的增删改查、分页和搜索

读什么：[PostgreSQL 文档：数组类型](https://www.postgresql.org/docs/current/arrays.html)；[Prisma 文档：Filtering and sorting](https://www.prisma.io/docs/orm/prisma-client/queries/filtering-and-sorting)（重点是 `contains` + `mode: insensitive` 和数组的 `has`）；[Prisma 文档：Indexes](https://www.prisma.io/docs/orm/prisma-schema/data-model/indexes)；NestJS 文档 OpenAPI 下的 [Mapped types](https://docs.nestjs.com/openapi/mapped-types)（`PartialType`、`OmitType`）。

测试：`test/03-clips.e2e-spec.ts`，除了最后两个批量同步的测试。

**插件现在的问题**：剪藏数据只存在浏览器的 IndexedDB 里：

- 读写入口是 [clip/src/lib/clip-store.ts](../clip/src/lib/clip-store.ts)，它通过消息交给 background 的 `clip-storage` 处理，用 Dexie 写进 IndexedDB。
- 字段定义在 [clip/src/lib/clip-db.ts](../clip/src/lib/clip-db.ts)。
- 换台电脑，数据就没了。

接口：

| 接口 | 说明 |
| --- | --- |
| `POST /clips` | 创建，201。同一用户重复的 url 返回 409 |
| `GET /clips?page&pageSize&q&source&tag` | 列表，返回 `{ items, total, page, pageSize }`，按 createdAt 从新到旧 |
| `GET /clips/:id` | 详情 |
| `PATCH /clips/:id` | 修改：title、summary、keyPoints、tags、rating、notes 等；不能改 url |
| `DELETE /clips/:id` | 删除，204 |

查询参数的规则：

- `page` 默认 1；`pageSize` 默认 20，最大 100。
- `q` 不区分大小写，匹配标题、摘要或正文片段。
- `source` 必须是插件支持的来源之一。
- `tag` 精确匹配。

返回的剪藏对象和插件的 `Clip` 类型对齐：

- 有 `id`、`source`、`url`、`title`、`rawTextSnippet`、`rawTextFull`、`summary`、`keyPoints`、`tags`、`rating`、`notes`、`syncedToFeishu`、`feishuRecordId`。
- 没有值的可选字段返回 `null`。
- `createdAt` 和 `updatedAt` 是**毫秒时间戳（number）**，因为插件里就是这么存的。

任务：

1. 设计 clips 表。写之前先想清楚这几件事：
   - `keyPoints`、`tags` 用 PostgreSQL 数组，还是建一张单独的标签表？各有什么好处？
   - 唯一约束怎么建？
   - 列表查询按什么排序？需要什么索引？
   - 插件里的 `images`（截图，可能很大）要不要存进数据库？阶段 6 可以在面试里讲这个取舍。
2. 写好 DTO 和校验，写好数据库对象和接口返回对象之间的转换（Date 转成毫秒时间戳）。
3. 用唯一约束防止重复：插入时 Prisma 会抛出 P2002 错误，把它转成 409。不要先查询再插入，想想为什么。

## 第 17 周：批量同步 + 插件接入云同步

读什么：[Prisma 文档：Transactions](https://www.prisma.io/docs/orm/prisma-client/queries/transactions) 中的 "Interactive transactions" 一节；[Prisma 文档：upsert](https://www.prisma.io/docs/orm/reference/prisma-client-reference#upsert)；[class-validator：验证嵌套对象](https://github.com/typestack/class-validator#validating-nested-objects)；了解离线优先的思路：[web.dev：离线说明书](https://web.dev/articles/offline-cookbook)。

测试：`test/03-clips.e2e-spec.ts` 的最后两个测试。

接口：`POST /clips/sync`

- 请求：`{ clips: [...] }`，1 到 100 条。
- 按 url 新增或更新，返回 `{ created, updated }`。
- 只要有一条不合法，整批拒绝。

任务：

1. 在一个事务里完成整批写入。想一想：如果写到第 50 条时数据库报错，前 49 条应该怎么办？
2. 改插件（手动验收）：
   - 登录后，把本地 IndexedDB 里的剪藏每 100 条一批调用 `/clips/sync` 上传。
   - 之后新建、修改、删除剪藏时，同时调用后端接口。
   - 网络失败时先保存在本地，等下次再同步。这就是离线优先，没有标准答案，把你的方案写进 README。

## 第 18 周：飞书导出移到后端（BullMQ 队列）

读什么：NestJS 文档 Techniques 下的 [Queues](https://docs.nestjs.com/techniques/queues)（BullMQ 部分）；[BullMQ 文档](https://docs.bullmq.io/)：Guide 下的 Queues、Workers、Jobs，以及 [Retrying failing jobs](https://docs.bullmq.io/guide/retrying-failing-jobs)；[Node 文档：crypto.createCipheriv](https://nodejs.org/api/crypto.html#cryptocreatecipherivalgorithm-key-iv-options)；[飞书文档：获取 tenant_access_token](https://open.feishu.cn/document/server-docs/authentication-management/access-token/tenant_access_token_internal) 和 [新增多维表格记录](https://open.feishu.cn/document/server-docs/docs/bitable-v1/app-table-record/create)。

测试：`test/04-feishu-export.e2e-spec.ts`

**插件现在的问题**：

- 飞书的 App Secret 存在插件里，见 [clip/src/lib/feishuBitable.ts](../clip/src/lib/feishuBitable.ts)。
- 导出失败没有重试。

接口：

| 接口 | 说明 |
| --- | --- |
| `PUT /integrations/feishu` | 保存 `{ appId, appSecret, appToken, tableId }`，返回 `{ appId, appToken, tableId, hasSecret: true }` |
| `GET /integrations/feishu` | 返回同上，没配置过返回 404 |
| `POST /clips/:id/export/feishu` | 立即返回 202 `{ jobId }`，导出在后台队列里完成 |
| `GET /exports/:jobId` | `{ jobId, state, attemptsMade, result?, failedReason? }` |

`GET /exports/:jobId` 返回值的细节：

- `state` 用 BullMQ 的任务状态。
- 只有 `state` 为 `completed` 时才带 `result: { recordId }`。
- 只有 `state` 为 `failed` 时才带 `failedReason`。

任务：

1. App Secret 用 AES-256-GCM 加密后存库，密钥是 `ENCRYPTION_KEY`，任何接口都不返回明文。可以用 `node:crypto` 的 `createCipheriv`。
   - 想一想：为什么不能像密码一样用 bcrypt 存？
2. 用 `@nestjs/bullmq` 建一个队列：
   - 任务最多尝试 3 次。
   - 失败后按指数退避重试，初始间隔用 `EXPORT_BACKOFF_MS`。
3. 在 Worker 里依次完成：
   - 解密 App Secret
   - 换取 `tenant_access_token`
   - 新增一条多维表格记录
   - 成功后把 `syncedToFeishu` 和 `feishuRecordId` 写回剪藏
   
   飞书接口的细节可以参考插件里现成的 `feishuBitable.ts`。
4. **飞书出错时 HTTP 状态码通常还是 200**，要检查响应里的 `code` 是否为 0，否则就会把失败当成成功。测试的模拟服务就是这么返回的。
5. 缓存 `tenant_access_token`，它的有效期是 2 小时。
6. 改插件（手动验收）：导出按钮改成调用后端接口，然后轮询任务状态；删掉插件里保存 App Secret 的代码。

## 第 19 周：上线准备

读什么：[Redis 文档：INCR 命令](https://redis.io/docs/latest/commands/incr/)，页面最后有 "Pattern: Rate limiter" 一节；NestJS 文档 Security 下的 [Rate limiting](https://docs.nestjs.com/security/rate-limiting)；[Docker 文档：多阶段构建](https://docs.docker.com/build/building/multi-stage/)；[Docker Compose 文档：控制启动顺序](https://docs.docker.com/compose/how-tos/startup-order/)；[GitHub Actions：Node.js 构建和测试](https://docs.github.com/zh/actions/use-cases-and-examples/building-and-testing/building-and-testing-nodejs)。

测试：`test/05-launch.e2e-spec.ts`

1. **AI 接口限流**：
   - 每个用户每分钟最多调用 `AI_RATE_LIMIT` 次，超出返回 429 和 `Retry-After` 头。
   - 计数存在 Redis 里。测试会启动第二个应用实例，检查两个实例共享同一个额度。
   - 实现方式有两种：
     - 用 `@nestjs/throttler` 加一个 Redis 存储。
     - 自己用 `INCR` 和 `EXPIRE` 写一个 Guard。
   - 两种都试试，想想固定窗口和滑动窗口有什么区别。
2. **Swagger**：在 `setup-app.ts` 里配置，所有业务接口都要出现在 `/docs-json` 里。
3. **Docker**（没有自动化测试，因为这台机器上没有 Docker；有 Docker 的话按下面的清单验收）：
   - 写一个多阶段构建的 `Dockerfile`：先构建，运行镜像里只放 `dist` 和生产依赖，用非 root 用户运行。
   - 在 `docker-compose.yml` 里加上 `server` 服务：等 postgres 健康检查通过再启动；启动前执行 `prisma migrate deploy`。
   - 验收：执行 `docker compose up` 后，`curl localhost:3000/health` 返回两个 `up`。
4. **GitHub Actions**：
   - 在仓库根目录的 `.github/workflows/` 下新建 `server.yml`：pnpm install、lint、build、`pnpm test:e2e`。e2e 测试不依赖 Docker，所以直接在 CI 里跑。
   - 注意：现在的 `clip/.github/workflows/submit.yml` 不在仓库根目录，GitHub 不会执行它，可以顺便挪到根目录。
5. 进阶（没有测试）：
   - 优雅关闭：`app.enableShutdownHooks()`，关闭时等正在运行的队列任务完成。
   - 结构化日志：用 pino 输出 JSON 格式的日志，并在日志里带上请求 id。
   - pnpm workspace：现在 `clip/` 和 `server/` 是两个独立的 pnpm 项目。可以在仓库根目录建 `pnpm-workspace.yaml` 统一管理，再把插件和后端共用的类型（比如 Clip）抽成一个共享包。合并时要把两边 `pnpm-workspace.yaml` 里的 `allowBuilds` 合到根目录，并重新生成锁文件。

## 遇到困难时

- 每个测试失败时的报错都写清楚了期望的结果。先读测试代码，再写实现。
- 模拟服务的代码在 `test/mocks/`，可以看到大模型和飞书接口会收到什么、返回什么。
- 文档：
  - [NestJS 队列](https://docs.nestjs.com/techniques/queues)
  - [BullMQ](https://docs.bullmq.io/)
  - [OpenAI Node SDK 流式](https://github.com/openai/openai-node#streaming-responses)
  - [MDN: Server-sent events](https://developer.mozilla.org/zh-CN/docs/Web/API/Server-sent_events/Using_server-sent_events)
  - [飞书多维表格 API](https://open.feishu.cn/document/server-docs/docs/bitable-v1/bitable-overview)
