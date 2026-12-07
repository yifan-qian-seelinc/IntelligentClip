# 1.5 事件循环

所属：第 1 章第 10-11 天，约 2 小时。这一节是面试的必考题。

## 读什么

1. [Node 入门：The Node.js Event Loop](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick)：**读两遍**。第一遍看懂各个阶段，第二遍重点看 `setImmediate()` vs `setTimeout()` 和 `process.nextTick()` 这两节。
2. [Node 入门：Understanding process.nextTick()](https://nodejs.org/en/learn/asynchronous-work/understanding-processnexttick) 和 [Understanding setImmediate()](https://nodejs.org/en/learn/asynchronous-work/understanding-setimmediate)。
3. [MDN：在 JavaScript 中通过 queueMicrotask() 使用微任务](https://developer.mozilla.org/zh-CN/docs/Web/API/HTML_DOM_API/Microtask_guide)。

## 怎么学

这一节不写函数，而是**预测输出顺序**：

1. 读 `snippets.ts` 里的一段代码，**在纸上**画出调用栈、nextTick 队列、微任务队列、定时器队列和 check 队列，一步一步推演。
2. 把预测写进 `predictions.ts`，然后运行 `pnpm s1 05`。
3. 预测错了**不要直接改答案**，先想清楚错在哪一步，再改。
4. 注意：所有代码都是在一个 `setTimeout` 回调里执行的。这一点会影响 `timeoutVsImmediate` 的结果。

第 10 天做前 3 段，第 11 天做后 3 段。

## 题目

| 题 | snippets.ts 里的代码段 | 考察的点 |
| --- | --- | --- |
| 1 | `basic` | 同步代码、微任务、宏任务的先后 |
| 2 | `nextTickVsPromise` | nextTick 队列和 Promise 微任务谁先执行 |
| 3 | `timeoutVsImmediate` | 在定时器阶段里注册 setTimeout 和 setImmediate |
| 4 | `asyncAwait` | `await` 之后的代码什么时候执行 |
| 5 | `microtaskBetweenTimers` | 两个定时器回调之间会不会清空微任务 |
| 6 | `nextTickInsidePromise` | 在微任务里注册 nextTick |

## 做完之后

对照 [答案](../../../answers/ch01-node-core/05-event-loop/ANSWER.md)，里面有每一段代码的逐步推演过程。
