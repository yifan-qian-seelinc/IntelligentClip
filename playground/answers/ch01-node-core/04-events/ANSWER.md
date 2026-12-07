# 1.4 事件：答案

## 怎样算做对了

`pnpm s1 04` 的 8 个测试全部通过。标准答案：[index.ts](./index.ts)

## 常见错误

| 写法 | 结果 |
| --- | --- |
| `once` 用一个包装函数 `wrapper` 注册，但存的是 `wrapper` | `off(name, 原函数)` 找不到它，测试“off 能移除 on 和 once 注册的监听”失败。标准答案的做法是保存 `{ fn: 原函数, once: true }` |
| `emit` 里直接遍历原数组，一边遍历一边删除 once 的监听器 | 删除会让数组后面的元素往前移，导致下一个监听器被跳过。要先复制一份再遍历 |
| 没有监听者时 `emit("error")` 返回 false | Node 的约定是没人处理的 error 必须抛出，否则错误会被悄悄吞掉 |
| `waitForEvent` 成功后没有 `clearTimeout` | 测试发现不了，但进程要多等一个定时器才能退出；定时器到期后还会再调用一次 reject（虽然不会生效，但逻辑是错的） |
| `waitForEvent` 只清理了自己等待的事件，没清理 error 监听 | 测试“事件发生时 resolve 第一个参数，并清理监听”检查 `listenerCount("error")` 时失败。在长期运行的服务里，每调用一次就泄漏一个监听器，最终触发 `MaxListenersExceededWarning` |

## 讲解

- **监听器是同步调用的**：`emit` 会按注册顺序**同步**调用所有监听器，全部调完才返回。所以在监听器里做耗时的同步操作，会阻塞发出事件的那段代码。
- **为什么 error 事件特殊**：Stream、http.Server、Socket 出错时都会发出 error 事件。如果没人监听还不抛出，错误就彻底消失了，所以 Node 选择让进程直接崩溃，逼你去处理它。
- **事件和 Promise 的转换**：`waitForEvent` 就是 Node 内置的 [events.once](https://nodejs.org/api/events.html#eventsonceemitter-name-options) 的简化版。`events.once` 还支持用 `AbortSignal` 取消，并且如果你等待的就是 error 事件本身，它不会把这次 error 当成失败。
- **清理三件套**：设置了监听器、定时器，就一定要考虑在成功、失败、超时三条路径上分别怎么清理。把清理逻辑写成一个 `cleanup` 函数，在每条路径的开头调用，是最不容易出错的写法。第 5 章的 SSE 代理也会用到同样的思路：客户端断开时要取消上游请求。
