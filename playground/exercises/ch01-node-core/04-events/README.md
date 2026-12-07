# 1.4 事件

所属：第 1 章第 8-9 天，约 2 小时。

## 读什么

1. [Node 入门：The Node.js Event emitter](https://nodejs.org/en/learn/asynchronous-work/the-nodejs-event-emitter)。
2. [Node 文档：Events](https://nodejs.org/api/events.html)：读 "Passing arguments and this to listeners"、"Asynchronous vs. synchronous"、"Handling events only once"、"Error events" 这四节，还有 [events.once](https://nodejs.org/api/events.html#eventsonceemitter-name-options)。

## 怎么学

1. 第 8 天写 `MiniEmitter`。先想清楚用什么数据结构存监听器（比如 `Map<string, Listener[]>`），以及 `once` 注册的函数怎样才能用原函数 `off` 掉。
2. 第 9 天写 `waitForEvent`。它把“事件”转成了 Promise，这是 Node 里非常常见的写法。重点是**无论成功、失败还是超时，都要清理干净监听器和定时器**。
3. 写完后对比一下 Node 自带的 `events.once`，它多处理了哪些情况？

## 题目

| 题 | 要写的内容 | 对应的测试 |
| --- | --- | --- |
| 1 | `on`、`emit`、`listenerCount` | on + emit 按注册顺序同步调用；没有监听者时 emit 返回 false |
| 2 | `once` | once 只触发一次 |
| 3 | `off` | off 能移除 on 和 once 注册的监听 |
| 4 | `error` 事件的特殊处理 | 没有监听的 error 事件直接抛出 |
| 5 | `waitForEvent` | 事件发生时 resolve 并清理监听、超时 reject、error 事件 reject |

## 做完之后

对照 [答案](../../../answers/ch01-node-core/04-events/ANSWER.md)。
