# 简历：项目经历部分（示例）

<!--
这是示例。下面的数字来自标准答案的实际情况（测试数量、限流次数、批量大小），
你写的时候必须换成你自己项目里真实测出来的数字，尤其是性能数据：用 autocannon 压测后再填。
-->

## 项目经历

**IntelligentClip：智能剪藏浏览器插件和后端服务**（个人项目，2026.03 - 2026.10）

技术栈：NestJS、TypeScript、PostgreSQL、Prisma、Redis、BullMQ、Docker、GitHub Actions、Plasmo、React

- 发现插件把大模型 API Key 存在浏览器本地并在前端直接调用的安全问题，设计并实现 NestJS 后端代理：用 SSE 流式转发回复，配合基于 Redis 的按用户限流（每分钟 20 次，多实例共享额度），Key 不再离开服务器
- 实现剪藏数据的云同步：PostgreSQL 唯一约束防止并发下的重复收藏，批量同步接口每批最多 100 条、在一个事务里按 url 幂等写入，插件离线时先写本地，联网后自动补传
- 把飞书多维表格导出从插件迁到后端 BullMQ 队列：接口 202 立即返回，失败按指数退避重试最多 3 次，飞书 token 缓存 2 小时，App Secret 改为 AES-256-GCM 加密存储
- 搭建测试体系：33 个 e2e 测试在内存中启动 PGlite 和 Redis，不依赖 Docker；33 个单元测试 1 秒内跑完，业务逻辑的行覆盖率 95%（门槛 70%）；在 GitHub Actions 上每次提交自动运行

## 技能

- TypeScript / Node.js：事件循环、Stream 和背压、异步并发控制
- NestJS：模块和依赖注入、守卫、管道、拦截器、异常过滤器、Swagger
- PostgreSQL / Prisma：索引设计、事务、迁移
- Redis / BullMQ：限流、缓存、任务队列和重试
- Docker、GitHub Actions
