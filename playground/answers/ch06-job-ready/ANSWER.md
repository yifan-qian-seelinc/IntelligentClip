# 第 6 章 求职准备：答案

## 怎样算做对了

1. 在 `playground/` 下执行 `pnpm s6`，10 个检查全部通过。
2. 有 Docker 的话，`docker compose -f server/docker-compose.yml up --build` 能把整套服务跑起来，`curl localhost:3000/health` 返回两个 `up`。
3. 推送到 GitHub 后，Actions 页面里 server 的工作流是绿色的。
4. 面试笔记合上之后，每个专题你都能对着录音讲 2 分钟，并且能举出自己代码里的例子。

`pnpm s6` 检查的是整个仓库，而你的插件代码里还有密钥相关的代码要自己删（见[第 5 章答案](../ch05-server/ANSWER.md)的第 15 周），所以 `pnpm verify:answers ch06` 不检查你的仓库，而是用下面这些文件拼出一个示例仓库来检查：

| 示例文件 | 放到仓库的位置 |
| --- | --- |
| [repo-example/README.md](./repo-example/README.md) | 根目录 `README.md` |
| [repo-example/.github/workflows/server.yml](./repo-example/.github/workflows/server.yml) | 根目录 `.github/workflows/server.yml` |
| [repo-example/server/Dockerfile](./repo-example/server/Dockerfile)、[.dockerignore](./repo-example/server/.dockerignore) | `server/` |
| [repo-example/server/docker-compose.yml](./repo-example/server/docker-compose.yml) | 替换 `server/docker-compose.yml` |
| [repo-example/server/vitest.config.ts](./repo-example/server/vitest.config.ts) | 替换 `server/vitest.config.ts` |
| [interview-notes.md](./interview-notes.md)、[resume.md](./resume.md) | `playground/exercises/ch06-job-ready/` |
| 第 5 章的 `src/` 和 `clip-changes/` | `server/src/`、`clip/src/` |

Dockerfile 和 docker-compose 在这台机器上没有 Docker，没能实际构建验证过，只通过了 `pnpm s6` 的静态检查。第一次在有 Docker 的机器上跑时，留意 pnpm 版本和 `pnpm-lock.yaml` 是否匹配。

## 第 20 周：测试和安全

**覆盖率怎么统计**：标准答案的 `vitest.config.ts` 只统计单元测试对“不依赖 HTTP 的逻辑”的覆盖率，把 `*.module.ts`（控制器和模块装配）、DTO、`main.ts` 排除掉，因为这些由 e2e 测试覆盖。实测结果：

| 统计方式 | 行覆盖率 | 耗时 |
| --- | --- | --- |
| 单元测试，按上面的范围统计（标准答案的配置） | 95.55% | 1 秒 |
| 单元测试，统计整个 `src/` | 22% | 1 秒 |
| e2e 测试，统计整个 `src/` | 96.67% | 16 分钟 |

最后一行之所以这么慢，是因为开启覆盖率后，e2e 测试加载 Nest、Prisma 等依赖时要做代码插桩，导入时间从几秒变成了 15 分钟，而且一个依赖队列计时的测试因此超时失败。所以 CI 里 e2e 不开覆盖率，只把它当成功能验收。

| 常见错误 | 结果 |
| --- | --- |
| 覆盖率门槛写在 `vitest.config.e2e.ts` 里 | `pnpm s6` 检查的是 `server/vitest.config.ts` |
| `include` 统计整个 `src/`，门槛 70% | 只有单元测试的话覆盖率只有 22% 左右，`pnpm test:cov` 失败，CI 一直是红的 |
| 把 `src/generated` 也算进去 | Prisma 生成的几万行代码拉低覆盖率，而且它不是你写的 |
| 为了凑覆盖率去测 getter、DTO | 覆盖率上去了，但这些测试不会发现任何 bug |

**覆盖率 100% 代表没有 bug 吗**：不代表。覆盖率只说明“这行代码被执行过”，不说明结果被检查过。一个没有任何 `expect` 的测试也能把覆盖率刷到 100%。它真正的用处是反过来用：找出**完全没被测到**的代码。

**OWASP API Top 10 对照**（面试很加分）：

| 风险 | 项目里的对应措施 |
| --- | --- |
| API1 对象级授权失效 | 所有查询都带 `userId` 条件，访问别人的数据返回 404 |
| API2 认证失效 | bcrypt、JWT 有效期、登录失败返回相同错误 |
| API3 对象属性级授权失效 | `forbidNonWhitelisted`，PATCH 不能改 url；响应里不带 userId 和密钥 |
| API4 资源消耗不受限制 | AI 接口按用户限流；请求体大小、分页大小、批量同步条数都有上限 |
| API8 安全配置错误 | 500 不泄露错误信息；密钥只放环境变量；Docker 不用 root 运行 |

## 第 21 周：文档

示例：[repo-example/README.md](./repo-example/README.md)。对照下面几点检查你自己的版本：

- 架构图里标出了 SSE 和队列分别用在哪里
- 快速开始的每一步都能复制粘贴执行，包括 `.env` 怎么填
- 每条设计决策都讲了“问题、备选方案、为什么选这个”，而不只是“我用了 X”
- 写了 Swagger 的地址

## 第 22 周：面试和简历

- 面试笔记的参考答案：[interview-notes.md](./interview-notes.md)。每个专题都是“结论 → 原理 → 项目里的例子”的结构。
- 简历示例：[resume.md](./resume.md)。里面的数字（33 个 e2e 测试、每分钟 20 次、每批 100 条、重试 3 次、覆盖率 95%）来自标准答案的实际情况。**你的简历里必须换成你自己测出来的数字**，尤其是压测得到的 QPS 和 P99：面试官一定会问“这个数字是怎么测的”。

**模拟面试的追问示例**（从简历第一条出发）：

1. 为什么用 SSE？答：单向推送、基于 HTTP、能复用鉴权
2. 用户网络断了怎么办？答：浏览器的 EventSource 会自动重连，但我们用的是 fetch 读流，需要插件自己处理：提示用户重试
3. 服务器怎么知道客户端断开了？答：`res.on('close')`
4. 断开后上游还在生成吗？答：会，所以要用 AbortController 取消上游请求
5. 你的代码里是怎么处理的？答：在 `ai.module.ts` 里，创建 AbortController，把 signal 传给 OpenAI SDK，在 close 事件里 abort

能连续答到第 5 层，并且能指出代码在哪里，这一条就经得起追问了。
