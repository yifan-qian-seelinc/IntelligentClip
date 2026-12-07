# 第 1 章：Node 核心（第 1-3 周）

目标：理解 Node 是怎么运行 JS 的，会用内置模块处理文件、配置、事件、异步和流。

## 本章各节

每一节的 README 都写了要读哪些文档、怎么学、要做哪几道题。答案在 [answers/ch01-node-core](../../answers/ch01-node-core)。

| 节 | 内容 | 天 |
| --- | --- | --- |
| [1.1](./01-modules/README.md) | 模块系统 | 2-3 |
| [1.2](./02-fs-path/README.md) | 文件系统和路径 | 4-5 |
| [1.3](./03-process-env/README.md) | process 和环境变量 | 6 |
| [1.4](./04-events/README.md) | 事件 | 8-9 |
| [1.5](./05-event-loop/README.md) | 事件循环 | 10-11 |
| [1.6](./06-async/README.md) | 异步编程 | 12-14 |
| [1.7](./07-stream/README.md) | Stream | 15-16 |
| [1.8](./milestone-csv-stats/README.md) | 里程碑：CSV 统计命令行工具 | 17-20 |

## 怎么做练习

每个目录下有两个文件：

- `index.ts`：你要补全的代码。函数签名和要求写在注释里，函数体目前是 `throw new Error("TODO")`。
- `index.test.ts`：自动化测试，不用改。测试全部通过就算这个练习过关。

```bash
cd playground
nvm use               # 切到 .nvmrc 里指定的 Node 24
pnpm s1               # 跑阶段 1 全部测试
pnpm s1:watch 02      # 边写边测：只跑文件路径包含 "02" 的测试，保存文件后自动重跑
```

一开始所有测试都是红的，这是正常的。

## 每日安排（每天 1 小时）

| 天 | 内容 | 练习 |
| --- | --- | --- |
| 1 | 用 nvm 管理 Node 版本；REPL；`node xx.js` 跑脚本；`package.json` 各字段的含义 | 无 |
| 2 | CommonJS 和 ESM 的区别：`require` 与 `import`、`module.exports` 与 `export`、`"type": "module"` | `01-modules` |
| 3 | `import.meta.url`、`createRequire`，以及为什么 ESM 里没有 `__dirname` | `01-modules` 完成 |
| 4 | `fs/promises`：读写文件、`readdir`、`mkdir`；`path`：`join` 与 `resolve` 的区别 | `02-fs-path` 前两题 |
| 5 | Node 的错误对象和错误码（`ENOENT`、`EACCES`）；路径穿越攻击 | `02-fs-path` 完成 |
| 6 | `process`：`argv`、`env`、`exitCode`、`cwd`；`.env` 文件和 12-Factor 配置原则 | `03-process-env` |
| 7 | 复习本周内容，把不懂的点记下来 | 无 |
| 8 | `EventEmitter`：`on`、`once`、`off`、`emit`；为什么 `error` 事件比较特殊 | `04-events` 的 `MiniEmitter` |
| 9 | 用 Promise 包装事件，以及清理监听器（防止内存泄漏） | `04-events` 完成 |
| 10 | **事件循环（上）**：调用栈、宏任务、微任务；阅读官方文档的事件循环章节 | `05-event-loop` 前三题 |
| 11 | **事件循环（下）**：`process.nextTick` 和 Promise 微任务的优先级；libuv 的各个阶段 | `05-event-loop` 完成 |
| 12 | Promise 组合：`all`、`allSettled`、`race`、`any`；`async/await` 的错误处理 | `06-async` 的 `withTimeout` |
| 13 | 重试与退避策略；并发控制的思路 | `06-async` 的 `retry` |
| 14 | 复习本周内容 | `06-async` 的 `mapLimit` |
| 15 | Buffer 与编码；四种流：Readable、Writable、Transform、Duplex | `07-stream` 的 `countLines` |
| 16 | `pipeline`、背压（backpressure）；读一遍 `milestone-csv-stats/gen-data.ts` 里背压的处理 | `07-stream` 完成 |
| 17 | `readline` 逐行读取；开始写里程碑 | `milestone-csv-stats/stats.ts` |
| 18 | 处理脏数据和边界情况 | `stats.ts` 完成 |
| 19 | 写命令行入口：参数、stdout 与 stderr、退出码 | `milestone-csv-stats/cli.ts` |
| 20 | 用 100 万行数据压测（见下文） | 里程碑完成 |
| 21 | 阶段总结：用自己的话写下事件循环和流的原理 | 无 |

进度慢了没关系，测试全部通过再进入阶段 2。

## 里程碑：CSV 统计工具

```bash
pnpm s1:gen-csv                # 生成 100 万行测试数据，文件约 40 MB，已被 git 忽略
pnpm s1:csv exercises/ch01-node-core/milestone-csv-stats/orders.local.csv
```

验收标准：

- `pnpm s1` 全部通过
- 处理 100 万行时，`peak memory` 不随文件大小线性增长，应该在 100 MB 以内
- 对比实验：试着把 `computeStats` 临时改成 `readFile` 整个读进来再 `split("\n")`，看看内存差多少

## 阅读资料

- [Node.js 官方入门](https://nodejs.org/en/learn)：Asynchronous Work、Manipulating Files、Command Line 三个章节
- [事件循环官方说明](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick)：第 10-11 天必读，读两遍
- [Stream 官方文档](https://nodejs.org/api/stream.html)：先读 "API for stream consumers" 部分

## 自测问题（第 21 天能答出来就算过关）

1. 为什么说 Node 是"单线程"的，却能同时处理上万个连接？
2. `process.nextTick` 和 `Promise.then` 谁先执行？为什么不建议大量使用 `nextTick`？
3. 什么是背压？不处理会发生什么？
4. ESM 和 CommonJS 能互相导入吗？各有什么限制？
