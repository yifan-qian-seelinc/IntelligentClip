# 1.6 异步编程

所属：第 1 章第 12-14 天，约 3 小时。

## 读什么

1. [MDN：使用 Promise](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Using_promises)：重点读“错误处理”和“组合”两部分。
2. [MDN：Promise.race](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Promise/race)、[Promise.all](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Promise/all)、[Promise.allSettled](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled)。
3. [Node 文档：Timers](https://nodejs.org/api/timers.html)：读 `setTimeout`、`clearTimeout` 和 `timeout.unref()`。
4. 拓展：[AWS 架构博客：Exponential Backoff And Jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/)，了解重试时为什么要加随机抖动。

## 怎么学

1. 第 12 天写 `withTimeout`：用 `Promise.race` 很容易写出来，难点在于 promise 先完成时要清掉定时器。
2. 第 13 天写 `retry`：想一想最后一次失败之后还要不要等待。
3. 第 14 天写 `mapLimit`：这是这一章最难的一题。提示：启动 `limit` 个“工人”，每个工人不断从共享的下标里取下一个任务。

## 题目

| 题 | 要写的函数 | 对应的测试 |
| --- | --- | --- |
| 1 | `withTimeout` | 按时完成就返回结果、超时以 TimeoutError reject、先完成时会清掉定时器 |
| 2 | `retry` | 失败后重试直到成功、全部失败时抛出最后一次的错误、两次尝试之间会等待 |
| 3 | `mapLimit` | 结果顺序与输入一致、同时进行的任务数不超过 limit、任一失败则整体 reject、空数组 |

## 做完之后

对照 [答案](../../../answers/ch01-node-core/06-async/ANSWER.md)。
