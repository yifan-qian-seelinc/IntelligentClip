# 第 6 章：求职准备（第 20-22 周）

目标：把 IntelligentClip 整理成能写进简历、经得起面试追问的作品。

答案在 [answers/ch06-job-ready](../../answers/ch06-job-ready/ANSWER.md)：面试专题的参考答案要点、简历示例，以及 Dockerfile、CI 和根目录 README 的示例。

验收：在 `playground/` 下执行 `pnpm s6`，它会检查整个仓库。三周结束时应该全部通过：

- 插件里不再有密钥
- 覆盖率门槛已配置
- Dockerfile、CI、根目录 README 都齐了
- 面试笔记和简历写完了

“仓库里没有提交 .env 等文件”这一项现在就是通过的，以后也要一直保持。

## 第 20 周：测试补强和安全收尾

读什么：[Vitest 文档：Mocking](https://vitest.dev/guide/mocking) 和 [Coverage](https://vitest.dev/guide/coverage)（包括 `thresholds` 配置）；NestJS 文档 Fundamentals 下的 [Testing](https://docs.nestjs.com/fundamentals/testing)；[OWASP API Security Top 10](https://owasp.org/API-Security/editions/2023/en/0x11-t10/)，逐条对照你的接口；[autocannon README](https://github.com/mcollina/autocannon#usage)。

1. **单元测试**：e2e 测试保证接口行为正确，单元测试负责把边界情况测细。给 `server/src` 里逻辑最多的 3 个地方各写一个 `*.spec.ts`，比如：
   - 加密解密：解密被篡改的密文时必须报错。
   - 飞书接口：返回 code 不为 0 时要抛错；token 过期后要重新获取。用 `vi.fn()` 模拟 fetch。
   - 剪藏的数据转换：Date 和毫秒时间戳互转；可选字段缺失时返回 null。
   - 限流 Guard：用 `vi.useFakeTimers()` 测试窗口切换时计数会不会重置。
2. **覆盖率门槛**：
   - 在 `server/vitest.config.ts` 里配置 `test.coverage.thresholds`，`lines` 至少设为 70。
   - 执行 `pnpm test:cov` 看哪些代码没被测到。
   - 想一想：覆盖率 100% 就代表没有 bug 吗？
3. **安全收尾**：
   - 确认插件里已经没有 `dangerouslyAllowBrowser`、`openAIKey` 和 `appSecret`。这是阶段 5 第 15 周和第 18 周的工作，`pnpm s6` 会检查。
   - 在 `server/` 执行 `pnpm audit`，看看依赖有没有已知漏洞。
4. **压测一次**（为简历准备数字）：
   - 执行 `pnpm dlx autocannon -c 50 -d 10 -H "Authorization=Bearer <token>" http://localhost:3000/clips`。
   - 记下 QPS 和 P99 延迟。
   - 试着去掉 clips 表的索引再测一次，对比结果。

## 第 21 周：文档

读什么：[Mermaid 文档：流程图](https://mermaid.js.org/syntax/flowchart.html)；[GitHub 文档：在 Markdown 里画图](https://docs.github.com/zh/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams)；了解架构决策记录（ADR）怎么写：[adr.github.io](https://adr.github.io/)；找 2-3 个你觉得写得好的开源项目 README 作为参考。

把仓库根目录的 `README.md` 改写成作品的门面。现在的 README 只介绍了插件，需要补充：

- **架构**：用 Mermaid 画一张图，包含：
  - 插件：content script、background
  - server：NestJS 各模块
  - PostgreSQL、Redis 和 BullMQ Worker
  - 大模型 API 和飞书 API
  
  标出 SSE 和队列分别用在哪里。
- **快速开始**：从 `git clone` 到 `docker compose up`，再到插件加载，每一步都有命令。新人照着做，10 分钟内应该能跑起来。
- **设计决策**：写 4-5 条，每条讲清楚三件事：遇到了什么问题，考虑过哪些方案，为什么选了现在这个。可以写这些：
  - 为什么要做后端代理，不让插件直接调用大模型
  - 为什么用 SSE，不用 WebSocket
  - 为什么飞书导出要放进队列
  - 限流为什么用 Redis，不在内存里计数
  - App Secret 为什么用 AES-GCM 加密，不用 bcrypt
- **接口文档**：写上 Swagger 的地址 `http://localhost:3000/docs`。
- 进阶：录一段 30 秒的 GIF，演示“剪藏 → AI 对话 → 导出飞书”的完整流程，放在 README 最上面。
- 进阶：部署到一台云服务器，或者 Railway、Fly.io 这类平台，在 README 里放上在线地址。

## 第 22 周：面试准备和简历

读什么：先复习 [interview-notes.md](./interview-notes.md) 每个专题里“关联练习”指向的代码和答案；事件循环部分重读第 1 章 1.5 节的答案；Redis 部分重读你在第 5 章写的限流代码，答案里的讲解也要看。

1. **面试笔记**：在 [interview-notes.md](./interview-notes.md) 里，把 9 个专题都用自己的话写一遍。每个专题都要结合你项目里的代码来讲。
2. **简历**：在 [resume.md](./resume.md) 里写至少 3 条项目经历。
   - 每条按“问题 → 方案 → 结果”来写，结果要有真实的数字。
   - 最有价值的一条就是计划里说的：“发现插件把密钥暴露在浏览器里，设计后端代理并落地”。
3. **模拟面试**：
   - 让朋友或 AI 扮演面试官，从你的简历出发连续追问 5 层。比如：为什么用 SSE → 断线了怎么办 → 怎么确认客户端已经断开 → 断开后上游的请求还会继续花钱吗 → 你的代码里是怎么处理的。
   - 答不上来的问题记下来，补进笔记里。
4. **看招聘要求**：
   - 在招聘网站上搜“Node.js”和“NestJS”，挑 10 个岗位，把要求里反复出现的关键词列出来，和自己会的东西对照。
   - 常见的缺口有 MySQL、微服务、Kafka 和 Linux 运维，挑一两个补一下概念，面试时能聊就行。

## 学完之后

`pnpm s6` 全部通过后，这个仓库就是你的作品集。面试时可以打开 GitHub 页面讲架构图，打开 Swagger 演示接口，打开测试代码讲你是怎么保证质量的。
