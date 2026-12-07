export class TimeoutError extends Error {
  constructor(ms: number) {
    super(`operation timed out after ${ms}ms`)
    this.name = "TimeoutError"
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * 给 promise 加超时：ms 毫秒内没完成就以 TimeoutError reject。
 * promise 先完成时要清掉定时器（否则进程会多等一个定时器才退出）。
 */
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  throw new Error("TODO")
}

/**
 * 失败重试：最多调用 fn 共 retries + 1 次，每次失败后等待 delayMs 再试。
 * fn 的参数是当前第几次尝试（从 1 开始）。
 * 全部失败时抛出最后一次的错误。调用后端接口（比如 OpenAI、飞书）时很常用。
 */
export async function retry<T>(
  fn: (attempt: number) => Promise<T>,
  options: { retries: number; delayMs: number }
): Promise<T> {
  throw new Error("TODO")
}

/**
 * 并发控制：对 items 逐个调用 fn，但同时进行中的调用不超过 limit 个。
 * 结果数组顺序和 items 一致。任一调用失败，整体 reject。
 * 场景：批量抓取 1000 个网页，不能一次性发出 1000 个请求。
 * 不要用第三方库（比如 p-limit），自己实现。
 */
export async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  throw new Error("TODO")
}
