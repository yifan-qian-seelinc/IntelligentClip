# 第 5 章 server：答案

## 怎样算整章做对了

在 `server/` 目录下：

1. `pnpm test:e2e` 的 33 个测试全部通过，**连续跑 3 次**都通过。
2. `pnpm test` 通过。标准答案有 33 个单元测试，分布在 9 个文件里，不到 1 秒就能跑完；第 6 章要求至少 3 个你自己写的单元测试文件，并且覆盖率达到 70%。
3. `pnpm exec tsc --noEmit` 和 `pnpm build` 都没有错误。
4. 第 15、17、18、19 周的手动验收清单全部打勾（见下面每周的内容）。

标准答案的文件结构：

```text
src/
  app.module.ts          ConfigModule、CoreModule、BullMQ 的 Redis 连接，以及各个业务模块
  app.controller.ts      GET /health（任何一项检查失败返回 503）
  app.service.ts         真正去查数据库和 Redis（附单元测试）
  setup-app.ts           Swagger
  core/
    core.module.ts       PrismaService、Redis 连接（REDIS token）、全局过滤器和管道
    api-exception.ts     自带 code 的异常类
    all-exceptions.filter.ts（附单元测试）
    validation.pipe.ts
  auth/auth.module.ts    注册、登录、/auth/me、JwtAuthGuard、@CurrentUser()
  ai/
    ai.module.ts         POST /ai/chat 的 DTO 和 SSE 转发
    prompt.ts            拼 system 提示词（附单元测试）
    rate-limit.guard.ts  Redis 固定窗口限流（附单元测试）
  clips/
    clips.dto.ts
    clip-mapper.ts       数据库对象和接口返回对象互相转换（附单元测试）
    clips.service.ts     增删改查、搜索、批量同步（附单元测试）
    clips.module.ts      控制器
  feishu/
    secret-box.ts        AES-256-GCM 加解密（附单元测试）
    feishu-client.ts     飞书接口和 token 缓存（附单元测试）
    feishu.module.ts     配置接口、导出接口、BullMQ Worker
prisma/
  schema.prisma
  migrations/20260801000000_init/migration.sql
clip-changes/            插件需要改的文件（第 15、17、18 周），路径相对于 clip/src
```

用标准答案替换你的代码试跑（会覆盖你的文件，先 `git stash` 或提交）：

```bash
cp -R playground/answers/ch05-server/src playground/answers/ch05-server/prisma server/
cd server && pnpm exec prisma generate && pnpm test:e2e
```

## 第 13 周：项目骨架

**怎样算做对了**：`pnpm test:e2e test/01` 的 5 个测试通过；`pnpm infra` 启动数据库和 Redis 后执行 `pnpm start:dev`，`curl localhost:3000/health` 返回两个 `up`；停掉 Redis 后再请求，返回 503 和 `"redis": "down"`。

| 常见错误 | 结果 |
| --- | --- |
| 在 service 里 `new Redis()` | 每个用到 Redis 的地方各开一个连接，测试结束时也没人关闭它们，Vitest 报“进程没有退出”。标准答案用 `useFactory` 创建一个共享的连接，注册成 `REDIS` token，再用一个 `OnApplicationShutdown` 的 provider 在关闭时 `quit()` |
| health 只返回 `{ status: 'ok' }`，不真的去查 | 测试能过，但数据库挂了 health 还是 ok，负载均衡器会继续把流量打到坏掉的实例上 |
| 健康检查失败时抛异常 | 返回的是统一错误格式，看不到是哪一项挂了。标准答案仍然返回 checks，只是状态码改成 503 |
| `REDIS_URL` 写死成 `localhost:6379` | 测试用的 Redis 端口是随机的，连不上 |

## 第 14 周：AI 代理和 SSE

**怎样算做对了**：`pnpm test:e2e test/02` 的 8 个测试通过；用 curl 能看到逐段输出：

```bash
TOKEN=$(curl -s localhost:3000/auth/login -H 'content-type: application/json' \
  -d '{"email":"you@example.com","password":"..."}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).accessToken')
curl -N localhost:3000/ai/chat -H "authorization: Bearer $TOKEN" -H 'content-type: application/json' \
  -d '{"messages":[{"role":"user","content":"用三句话介绍 Node.js"}]}'
# data: {"delta":"Node.js"}
# data: {"delta":" 是一个"}
# ...
# data: {"done":true}
```

`-N` 关掉 curl 的缓冲，你应该看到文字是一段一段冒出来的，而不是最后一次性出现。

| 常见错误 | 结果 |
| --- | --- |
| 没用 `@Res()`，直接 `return` 一个字符串 | Nest 等所有内容拼好才发送，测试“真正的流式”3 秒后超时 |
| 先 `res.flushHeaders()` 再调用上游 | 上游返回 401 时状态码已经是 200 了，测试“返回 502”失败。必须先拿到上游的流（`await create(...)` 成功），再写响应头 |
| 把 OpenAI 的 `err.message` 返回给客户端 | 模拟服务的错误信息里带着 Key，测试检查响应里没有 `sk-test-secret-key` 时失败。真实的 OpenAI 也会在错误信息里带上部分 Key |
| `role` 允许 `system` | 用户可以发一条 system 消息，覆盖服务器的提示词（提示词注入） |
| 没设置 `maxRetries: 0` | OpenAI SDK 默认会自动重试。模拟服务只失败一次，重试就成功了，所以测试“返回 502”失败；线上则是用户要多等好几秒才看到报错 |
| 没处理客户端断开 | 测试发现不了。用户关掉面板后，服务器还在接收上游的回复，照样计费。标准答案在 `res.on('close')` 里调用 `abort()` |

**讲解**：为什么不能用 Nest 的 `@Sse()`？它要求返回一个 Observable，并且只能处理 GET 请求；而聊天的请求体里有整个对话历史，放不进 URL。用 `@Res()` 的代价是 Nest 的拦截器拿不到返回值，响应也要自己写。

## 第 15 周：插件接入登录和 AI 代理（手动验收）

参考代码在 [clip-changes/](./clip-changes/) 下，路径相对于 `clip/src`：

| 文件 | 内容 |
| --- | --- |
| [lib/server-api.ts](./clip-changes/lib/server-api.ts) | 新增。登录、保存 token、带 token 请求、读取 SSE、批量同步、导出并轮询 |
| [background/ports/chat.ts](./clip-changes/background/ports/chat.ts) | 替换原文件。改成调用 `streamChat`，把增量累加成前端期望的全文 |

这两个文件已经放进插件源码里做过类型检查。插件的其他地方还需要你自己改，下面这些文件引用了 Key 或 App Secret（`rg -l "openAIKey|dangerouslyAllowBrowser|appSecret" clip/src`）：

- 删除：`utils/llm.ts`、`lib/atoms/openai.ts`、`lib/api-config-store.ts`，以及所有 `*.old.tsx`
- 改为调用 `server-api.ts`：`background/ports/completion.ts`，以及调用 AI 的组件（`components/chat-prompt-form.tsx`、`components/extension-panels.tsx`、`components/floating-dock/panels/youtube-panel.tsx`、`contents/SidebarFloatPanel.tsx`、`contents/floatBtn.tsx`、`contents/selection-clipper.tsx`、`contexts/summary-context.tsx`）。这些组件现在是把 Key 读出来放进 `context.openAIKey` 传给后台，删掉这部分即可
- 设置页 `options.tsx`：删掉填 Key 的表单，换成登录表单，调用 `login()`
- 历史页 `tabs/history.tsx`、`lib/feishuBitable.ts`、`lib/atoms/feishu.ts`：第 18 周处理

**手动验收清单**：

- [ ] 没登录时打开对话，提示“请在设置页登录”
- [ ] 在设置页登录后，和视频对话能看到逐字输出
- [ ] 在 Chrome 的 `chrome://extensions` 里打开插件的 service worker 控制台，Network 面板里请求的是 `localhost:3000/ai/chat`，请求头里没有任何大模型的 Key
- [ ] 把服务器的 `JWT_SECRET` 改掉再重启，插件里再发一条消息，提示“登录已过期”
- [ ] `rg "dangerouslyAllowBrowser|openAIKey" clip/src` 没有输出

**讲解**：token 存在 `chrome.storage.local` 里，网页上的脚本读不到，比 Web 应用的 localStorage 安全（网页上任何一个 XSS 都能读走 localStorage）。但它没有加密，本机的恶意软件仍然能读到，所以 token 要有过期时间。

## 第 16 周：剪藏的增删改查

**怎样算做对了**：`pnpm test:e2e test/03` 中除了最后两个以外的测试通过。

| 常见错误 | 结果 |
| --- | --- |
| `createdAt` 用了 `@db.Date` | 只存日期，测试“分页：按 createdAt 从新到旧排序”失败，因为 25 条数据只差 1 毫秒 |
| 先查 url 是否存在，再插入 | 两个请求同时创建同一个 url 时，都会查到“不存在”，然后都插入成功。依靠数据库的 `@@unique([userId, url])`，捕获 P2002 才可靠 |
| 只建了 `@@unique([url])` | 不同用户不能收藏同一个网页，测试“不同用户互不影响”失败 |
| 返回 Prisma 对象 | `createdAt` 变成 ISO 字符串而不是数字；还会带出 `userId` |
| `q` 搜索用 `contains` 但没加 `mode: 'insensitive'` | 测试“关键词不区分大小写”失败 |
| `tag` 用 `hasSome: [tag]` | 结果一样，但语义上 `has` 更准确 |
| UpdateClipDto 手写一遍所有字段 | 能用，但 CreateClipDto 改了规则，UpdateClipDto 很容易忘记同步。`PartialType(OmitType(...))` 会自动继承校验规则 |

**设计决策（面试会问）**：

- **tags 用数组列还是单独的表**：标准答案用 PostgreSQL 数组，查询简单（`has`），一次读出不需要 JOIN。代价是不能给标签加属性（颜色、描述），统计“每个标签有多少剪藏”要用 `unnest`。如果标签要在多个用户之间共享或者需要重命名，就该用单独的表。
- **images 存不存数据库**：不存。截图可能有几 MB，放进数据库会让备份和查询都变慢。正确的做法是上传到对象存储（S3、OSS），数据库只存 URL。
- **索引**：`@@index([userId, createdAt(sort: Desc)])` 正好对应列表接口的“按用户过滤、按时间倒序”。`@@unique([userId, url])` 本身也是一个索引，按 url 查重时会用到。

## 第 17 周：批量同步

**怎样算做对了**：`pnpm test:e2e test/03` 全部 11 个测试通过。

| 常见错误 | 结果 |
| --- | --- |
| 用 `Promise.all` 并发 upsert，不在事务里 | 第 2 条数据不合法时第 1 条已经写进去了。不过这种情况在 ValidationPipe 那一层就被拦住了；真正的风险是写到一半数据库出错，留下一半数据 |
| 用 `$transaction([...])`（数组形式） | 能用，但没法在事务里先统计已有多少条。标准答案用交互式事务 `$transaction(async (tx) => ...)` |
| 用 upsert 的返回值判断是新增还是更新 | Prisma 的 upsert 不会告诉你这一点。标准答案在事务开始时先 `count` 一次已存在的 url |
| 用 `createMany({ skipDuplicates: true })` | 只能新增，已存在的不会更新 |
| 嵌套的 DTO 没加 `@Type(() => CreateClipDto)` | class-transformer 不知道数组里是什么类型，`@ValidateNested` 什么都不校验，非法的 source 被放行 |

**手动验收清单**：

- [ ] 插件里已有 100 多条剪藏时登录，后端 `/clips` 的 `total` 和插件里的数量一致
- [ ] 断网后新建一条剪藏，插件里能看到；恢复网络后（或重新打开插件）这条剪藏同步到了后端
- [ ] 在插件的 README 里写清楚离线时的处理方案：本地先写 IndexedDB，记一个“待同步”标记，下次成功联网时批量上传

**讲解**：离线优先的核心是“本地是主数据，服务器是备份”。插件的每次写入都先写 IndexedDB，界面立即更新；再在后台尝试同步，失败了下次再试。按 url 做 upsert 是让同步可以安全重试的关键：同一批数据上传两次，结果和上传一次一样（这叫幂等）。

## 第 18 周：飞书导出和 BullMQ

**怎样算做对了**：`pnpm test:e2e test/04` 的 6 个测试通过；手动验收见下面。

| 常见错误 | 结果 |
| --- | --- |
| App Secret 用 bcrypt 存 | bcrypt 是单向的，存进去就取不出来了，而调用飞书时必须拿到明文。所以只能用可以解密的对称加密 |
| 加密时 iv 写死 | GCM 模式下同一个密钥重复使用 iv，攻击者可以推算出明文。iv 每次随机生成，和密文存在一起（iv 不需要保密） |
| 用 AES-CBC 而不是 GCM | 能用，但 CBC 没有完整性校验，密文被篡改了也能解出一串乱码，而不会报错 |
| 只看 HTTP 状态码判断飞书是否成功 | 飞书出错时也返回 200，失败被当成了成功，测试“失败两次后第三次成功”失败 |
| 在控制器里直接调用飞书，再返回结果 | 飞书慢或者限流时请求一直挂着，失败了也没有重试 |
| 任务数据里放 App Secret | 任务数据存在 Redis 里，就等于把明文放进了 Redis。标准答案只放 `userId` 和 `clipId`，Worker 执行时再查库、解密 |
| `GET /exports/:jobId` 不检查任务属于谁 | Bob 能看到 Alice 的导出结果。任务 id 是自增数字，很好猜 |
| token 不缓存 | 测试“tenant_access_token 要缓存起来”失败。飞书对获取 token 的接口有频率限制 |

**手动验收清单**：

- [ ] 在设置页填好飞书配置（调用 `PUT /integrations/feishu`），再刷新页面，App Secret 输入框是空的，只显示“已配置”
- [ ] 在 Prisma Studio 里查看 `feishu_integrations` 表，`app_secret_encrypted` 是一串 base64，看不出原文
- [ ] 点导出按钮后界面立即有反馈（“导出中”），几秒后变成“已同步”；飞书多维表格里能看到这条记录
- [ ] 把飞书配置里的 tableId 改成一个不存在的值，导出失败，插件里能看到失败原因
- [ ] `rg appSecret clip/src` 没有输出

**讲解**：为什么要用队列？导出是一个“慢、可能失败、需要重试”的操作。放进队列后，接口只负责登记任务，立即返回 202；Worker 在后台执行，失败了 BullMQ 按指数退避自动重试（测试里初始间隔是 50ms，所以两次重试分别等 50ms 和 100ms；线上的默认值是 2 秒和 4 秒）。服务器重启也不会丢任务，因为任务存在 Redis 里。

## 第 19 周：上线准备

**怎样算做对了**：`pnpm test:e2e test/05` 的 3 个测试通过；Docker 和 CI 的验收见下面。

| 常见错误 | 结果 |
| --- | --- |
| 用 `@nestjs/throttler` 的默认内存存储 | 计数存在进程内存里，测试“部署多个实例时共享同一个额度”失败 |
| 先 `INCR`，再单独 `EXPIRE` | 两条命令之间进程崩溃的话，这个 key 永远不会过期，用户被永久限流。标准答案用 `MULTI` 一起执行，`EXPIRE ... NX` 只在第一次设置过期时间 |
| 每次 `EXPIRE` 都不加 `NX` | 每次请求都把过期时间重置成 60 秒，只要用户一直在请求，计数就永远不会清零 |
| 限流守卫放在 JwtAuthGuard 前面 | 拿不到用户 id |
| Retry-After 固定写 60 | 测试能过，但不准确。标准答案返回距离当前窗口结束还有几秒 |

**固定窗口和滑动窗口**：标准答案是固定窗口，按自然分钟计数。缺点是用户可以在 0:59 发 20 次、1:00 再发 20 次，两秒内发了 40 次。滑动窗口（用 Redis 的有序集合记录每次请求的时间戳，统计最近 60 秒内的数量）没有这个问题，但每个请求要存一条记录，占用的内存更多。对于“防止有人刷爆 AI 额度”这个目的，固定窗口已经够用。

Dockerfile、docker-compose、GitHub Actions 的标准答案在 [第 6 章的 repo-example](../ch06-job-ready/repo-example/) 里，因为第 6 章的测试会检查它们。

**手动验收清单**（需要 Docker）：

- [ ] `docker build -t clip-server server/` 成功。用 `docker images` 记下镜像大小，再试试把 Dockerfile 改成单阶段构建，比较两者的差别，面试时可以讲
- [ ] `docker run --rm clip-server whoami` 输出的不是 root
- [ ] `docker compose -f server/docker-compose.yml up` 后，`curl localhost:3000/health` 返回两个 `up`
- [ ] 打开 http://localhost:3000/docs，点 Authorize 填入 token，能直接调用 `/clips`
- [ ] 推送到 GitHub 后，Actions 页面里 server 的工作流是绿色的
