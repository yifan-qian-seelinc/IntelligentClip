# Node.js / NestJS 学习课程

配合学习计划使用，共 22 周，每天 1 小时。仿照上学时的“练习册 + 参考书 + 答案”来组织：

| | 在哪里 | 里面有什么 |
| --- | --- | --- |
| 练习册 | [exercises/](./exercises) | 按章节排列的题目：起始代码（函数体是 `throw new Error("TODO")` 或 TODO 注释）和验收测试 |
| 参考书 | 每一节的 `README.md` | 这一节要读哪些文档的哪几段、怎么安排学习、要做哪几道题 |
| 答案 | [answers/](./answers) | 和练习册一一对应。每份 `ANSWER.md` 写了怎样算做对、常见错误和讲解，旁边是标准答案的代码 |

## 怎么用

1. 打开这一节的 `README.md`，按“读什么”读文档，每天最多 20 分钟。
2. 在 `exercises/` 里写代码，用 watch 模式边写边跑测试，比如 `pnpm s1:watch 02`。
3. 测试全部通过，就说明做对了。这时再打开 `answers/` 里对应的 `ANSWER.md`，对照讲解，看看标准答案和你的写法有什么不同。
4. 卡住超过 30 分钟，可以先看 `ANSWER.md` 的“常见错误”部分。还是不行再看标准答案，但看完要合上，自己重新写一遍。
5. 测试代码不要改。卡住了先读测试，它就是最精确的需求说明。

## 准备环境

```bash
nvm install 24     # 课程需要 Node 24；系统默认的 Node 20 留给插件 clip/ 用
cd playground
nvm use            # 读取 .nvmrc，切换到 24
pnpm install
```

`exercises/ch04-nestjs/` 和仓库根目录的 `server/` 是独立的项目，要在各自的目录里再执行一次 `nvm use && pnpm install`。

## 目录

| 章 | 周 | 练习册 | 答案 | 验收命令 |
| --- | --- | --- | --- | --- |
| 1. Node 核心 | 1-3 | [ch01-node-core](./exercises/ch01-node-core/README.md) | [答案](./answers/ch01-node-core) | `pnpm s1` |
| 2. HTTP 和 Express | 4-5 | [ch02-http-express](./exercises/ch02-http-express/README.md) | [答案](./answers/ch02-http-express) | `pnpm s2` |
| 3. SQL 和 Prisma | 6-8 | [ch03-sql-prisma](./exercises/ch03-sql-prisma/README.md) | [答案](./answers/ch03-sql-prisma) | `pnpm s3`，`pnpm s3:milestone` |
| 4. NestJS | 9-12 | [ch04-nestjs](./exercises/ch04-nestjs/README.md) | [答案](./answers/ch04-nestjs/ANSWER.md) | 在该目录执行 `pnpm test:e2e` |
| 5. 给插件补后端 | 13-19 | [ch05-server](./exercises/ch05-server/README.md)，代码在 `../server` | [答案](./answers/ch05-server/ANSWER.md) | 在 `server/` 执行 `pnpm test:e2e` |
| 6. 求职准备 | 20-22 | [ch06-job-ready](./exercises/ch06-job-ready/README.md) | [答案](./answers/ch06-job-ready/ANSWER.md) | `pnpm s6` |

各章的数据库怎么准备：

- 第 1 章、第 2 章和第 3 章的 SQL 练习不需要数据库。
- 第 3 章的 Prisma 里程碑和第 4 章需要一个本地 PostgreSQL。有 Docker 就用 `docker compose`，没有就用 PGlite 代替，具体命令见各自的 README。
- 第 5 章的测试会自己在内存里启动数据库和 Redis，什么都不用准备。

## 检查答案本身

`pnpm verify:answers` 会把答案复制到一份临时的练习册里，然后运行所有测试，用来确认标准答案确实能通过全部测试。这条命令是给维护课程的人用的，学习时用不到。

## 每天的习惯

- 当天的测试通过后，提交一次：`git add -A && git commit -m "ch01: 02-fs-path"`。
- 可以让 AI 解释概念、审查你写的代码。但前 12 周不要让 AI 直接写实现，否则测试虽然通过了，你却没学会。
