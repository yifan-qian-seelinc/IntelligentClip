# 1.5 事件循环：答案

## 怎样算做对了

`pnpm s1 05` 的 6 个测试全部通过，**并且**下面每一段的推演你都能不看答案讲出来。如果有一题是猜对的，那就不算做对。

标准答案：[predictions.ts](./predictions.ts)

## 先记住这张图

```text
   ┌───────────────────────────┐
┌─>│ timers         setTimeout / setInterval 的回调
│  ├───────────────────────────┤
│  │ pending callbacks
│  ├───────────────────────────┤
│  │ poll           大部分 I/O 回调（读文件、网络）
│  ├───────────────────────────┤
│  │ check          setImmediate 的回调
│  ├───────────────────────────┤
└──┤ close callbacks
   └───────────────────────────┘

每执行完一个回调（不是一个阶段），Node 都会先清空两个队列：
  1. process.nextTick 队列
  2. Promise 微任务队列
清空微任务时如果又产生了新的 nextTick，等这一轮微任务清空后再处理
```

## 逐题推演

所有代码都在一个 `setTimeout` 回调里执行，也就是说，执行时事件循环正处在 **timers 阶段**。

**basic：A D C B**

1. 同步执行 `A`；`setTimeout` 把 B 放进定时器队列；`then` 把 C 放进微任务队列；同步执行 `D`。
2. 当前回调结束，清空微任务：`C`。
3. 下一次进入 timers 阶段：`B`。

**nextTickVsPromise：S T1 P1**

同步执行 `S`。回调结束后，先清空 nextTick 队列（`T1`），再清空 Promise 微任务（`P1`）。

**timeoutVsImmediate：IMMEDIATE TIMEOUT**

当前在 timers 阶段。新注册的 setTimeout 要等**下一轮**的 timers 阶段才执行；而这一轮接下来会经过 check 阶段，所以 setImmediate 先执行。

注意：如果这段代码放在主模块的顶层执行（不在任何回调里），两者的顺序是**不确定**的，取决于进程启动有多快。这是面试的高频陷阱题。

**asyncAwait：S1 F1 S2 F2**

调用 `f()` 时，`await` 之前的代码是同步执行的（`F1`）。`await` 让 f 暂停，把后面的代码放进微任务队列，然后回到调用方继续执行 `S2`。同步代码结束后清空微任务：`F2`。

**microtaskBetweenTimers：T1 P1 T2**

两个定时器都到期了，它们在同一个 timers 阶段里依次执行。但每执行完**一个**回调就会清空一次微任务，所以 `P1` 插在 `T1` 和 `T2` 之间。Node 11 之前的版本会输出 T1 T2 P1，这是一个历史上的行为变化，Node 11 起和浏览器保持一致了。

**nextTickInsidePromise：N1 P1 P2 N2**

1. 同步部分结束后：nextTick 队列里有 N1，微任务队列里有 P1。
2. 先清空 nextTick：`N1`。
3. 再清空微任务：执行 `P1`，它注册了 nextTick N2，并让第二个 then（P2）进入微任务队列。V8 会一直清空微任务队列，直到为空，所以接着执行 `P2`。
4. 微任务清空后，Node 再检查 nextTick 队列：`N2`。

## 常见错误

| 错误的想法 | 实际情况 |
| --- | --- |
| “setTimeout(fn, 0) 会立刻执行” | 最早也要等当前同步代码和所有微任务执行完，并且要等到下一次进入 timers 阶段 |
| “nextTick 是下一轮事件循环” | 名字起得不好。它比 Promise 微任务还要早，在当前回调结束后立刻执行 |
| “await 之后的代码是同步的” | await 一定会让出执行权，哪怕 await 的是一个普通值 |
| “setImmediate 总是比 setTimeout 0 晚” | 在 I/O 回调或定时器回调里，setImmediate 反而一定更早 |

## 讲解：为什么要关心这些

- **CPU 密集的同步代码会卡住所有请求**：事件循环只有一个线程。一个接口里跑一个 2 秒的同步循环，这 2 秒内所有其他请求都得等着。
- **递归调用 nextTick 会饿死 I/O**：nextTick 队列不清空，事件循环就进不了下一个阶段。所以 Node 官方建议优先用 `setImmediate` 或 `queueMicrotask`。
