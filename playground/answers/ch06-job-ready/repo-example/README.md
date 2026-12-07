# IntelligentClip

剪藏网页、YouTube 和 B 站视频，用 AI 总结和对话的浏览器插件，以及它的后端服务。

- `clip/`：浏览器插件（Plasmo + React）
- `server/`：后端服务（NestJS + PostgreSQL + Redis）

## 架构

```mermaid
flowchart LR
  subgraph browser[浏览器插件 clip/]
    cs[content script<br/>网页上的侧边栏、剪藏按钮] -- 消息 --> bg[background<br/>service worker]
    opt[设置页<br/>登录、飞书配置] --> bg
    idb[(IndexedDB<br/>本地剪藏)]
    bg --- idb
  end

  bg -- "HTTPS + JWT" --> auth

  subgraph server[server/ NestJS]
    auth[AuthModule<br/>JWT 守卫]
    auth --> ai[AiModule<br/>限流 + SSE 转发]
    auth --> clips[ClipsModule<br/>增删改查、批量同步]
    auth --> fs[FeishuModule<br/>配置、提交导出任务]
    worker[BullMQ Worker<br/>飞书导出]
  end

  clips --> pg[(PostgreSQL<br/>用户、剪藏、飞书配置)]
  fs --> pg
  ai --> redis[(Redis<br/>限流计数、任务队列)]
  fs -- 入队 --> redis
  redis -- 取任务 --> worker
  worker --> pg
  ai -- "SSE 流式" --> llm[大模型<br/>兼容 OpenAI 的接口]
  worker -- "失败重试 3 次" --> feishu[飞书多维表格 API]
```

- 插件只保存登录 token，不再保存任何大模型 Key 或飞书 App Secret。
- AI 对话：插件把对话发给 `POST /ai/chat`，服务器带上 Key 请求大模型，把回复以 SSE 的形式逐段转发回来。
- 剪藏同步：插件先写本地 IndexedDB，再调用后端接口同步；离线时留在本地，联网后批量补传。
- 飞书导出：接口只登记任务并立即返回，由后台 Worker 完成导出，失败自动重试。

## 快速开始

需要 Node 24、pnpm 12、Docker。

```bash
# 1. 启动数据库和 Redis
cd server
cp .env.example .env          # 填上大模型的 API Key，生成 ENCRYPTION_KEY
docker compose up -d postgres redis

# 2. 启动后端
pnpm install
pnpm db:deploy
pnpm start:dev                # http://localhost:3000，接口文档在 http://localhost:3000/docs

# 3. 启动插件
cd ../clip
pnpm install
pnpm dev                      # 在 chrome://extensions 里加载 build/chrome-mv3-dev
```

也可以用 Docker 把后端整套跑起来：`docker compose -f server/docker-compose.yml up --build`。

测试：

```bash
cd server
pnpm test         # 单元测试，带覆盖率：pnpm test:cov
pnpm test:e2e     # 33 个 e2e 测试，在内存里启动 PostgreSQL 和 Redis，不需要 Docker
```

## 设计决策

### 为什么要加后端

插件原来在浏览器里直接调用大模型，API Key 存在本地，任何安装插件的人都能从开发者工具里拿到。把调用移到服务器以后，Key 只存在服务器的环境变量里，还可以按用户限流、控制成本。

### 为什么用 SSE 而不是 WebSocket

AI 回复只需要服务器单向推送。SSE 就是一个普通的 HTTP 响应，能直接复用登录、限流和接口文档；WebSocket 需要单独处理鉴权和重连。部署在 Nginx 后面时，响应头里的 `X-Accel-Buffering: no` 会关闭代理缓冲。

### 剪藏的标签用 PostgreSQL 数组

标签只是简单的字符串，用数组列查询简单（`tags @> ARRAY['node']`），读一条剪藏不需要 JOIN。代价是不能给标签加属性；如果以后要支持标签重命名或者共享标签，再拆成单独的表。

### 用唯一约束防止重复收藏

`(user_id, url)` 上有唯一约束，插入冲突时返回 409。不用“先查询再插入”，因为两个请求同时到达时，两次查询都会返回“不存在”。

### 飞书导出放进队列

飞书接口慢、会限流、可能失败。接口立即返回 202 和任务 id，Worker 在后台执行，失败按指数退避重试最多 3 次。App Secret 用 AES-256-GCM 加密后存库，任务数据里只放 id，不放密钥。

### 限流用 Redis 固定窗口

计数存在 Redis 里，部署多个实例时共享同一个额度。固定窗口在两个窗口交界处最多会放过两倍的请求，但实现简单、内存占用小，对控制 AI 成本来说足够。

## 接口文档

后端启动后打开 http://localhost:3000/docs，点右上角的 Authorize 填入登录后拿到的 token，可以直接在页面上调用接口。
