// 这个文件不用改。每段代码都会在一个 setTimeout 回调里执行（也就是从"定时器阶段"开始），
// 你的任务是在 predictions.ts 里写出每段代码的 log 输出顺序。
// 先自己推理，写下答案再跑测试；答错了就对照 README 里的事件循环图找原因。

type Log = (label: string) => void

export const snippets: Record<string, (log: Log) => void> = {
  basic(log) {
    log("A")
    setTimeout(() => log("B"), 0)
    Promise.resolve().then(() => log("C"))
    log("D")
  },

  nextTickVsPromise(log) {
    Promise.resolve().then(() => log("P1"))
    process.nextTick(() => log("T1"))
    log("S")
  },

  timeoutVsImmediate(log) {
    setTimeout(() => log("TIMEOUT"), 0)
    setImmediate(() => log("IMMEDIATE"))
  },

  asyncAwait(log) {
    async function f() {
      log("F1")
      await null
      log("F2")
    }
    log("S1")
    f()
    log("S2")
  },

  microtaskBetweenTimers(log) {
    setTimeout(() => {
      log("T1")
      Promise.resolve().then(() => log("P1"))
    }, 0)
    setTimeout(() => log("T2"), 0)
  },

  nextTickInsidePromise(log) {
    Promise.resolve()
      .then(() => {
        log("P1")
        process.nextTick(() => log("N2"))
      })
      .then(() => log("P2"))
    process.nextTick(() => log("N1"))
  }
}
