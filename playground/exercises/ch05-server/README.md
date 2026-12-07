# 第 5 章：给 IntelligentClip 补后端（第 13-19 周）

这一章的练习不在这个目录里，而是在仓库根目录的 [server/](../../../server/README.md)。它就是插件真正要用的后端，所以和插件 `clip/` 放在同一层。

- 练习说明、每周要读的文档、题目：[server/README.md](../../../server/README.md)
- 验收测试：`server/test/`，在 `server/` 目录执行 `pnpm test:e2e`
- 答案：[answers/ch05-server](../../answers/ch05-server/ANSWER.md)

| 周 | 内容 | 测试文件 |
| --- | --- | --- |
| 13 | 项目骨架：健康检查、统一错误格式、登录 | `01-foundation` |
| 14 | AI 代理：SSE 流式转发 | `02-ai-proxy` |
| 15 | 插件接入登录和 AI 代理 | 手动验收 |
| 16 | 剪藏的增删改查、分页和搜索 | `03-clips` |
| 17 | 批量同步，插件接入云同步 | `03-clips` 的最后两个测试，插件部分手动验收 |
| 18 | 飞书导出：BullMQ 队列和重试 | `04-feishu-export` |
| 19 | 上线准备：Redis 限流、Swagger、Docker、CI | `05-launch` |
