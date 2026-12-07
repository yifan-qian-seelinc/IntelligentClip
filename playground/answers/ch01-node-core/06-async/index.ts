export class TimeoutError extends Error {
  constructor(ms: number) {
    super(`operation timed out after ${ms}ms`)
    this.name = "TimeoutError"
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new TimeoutError(ms)), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (err) => {
        clearTimeout(timer)
        reject(err)
      }
    )
  })
}

export async function retry<T>(
  fn: (attempt: number) => Promise<T>,
  options: { retries: number; delayMs: number }
): Promise<T> {
  let lastError: unknown
  for (let attempt = 1; attempt <= options.retries + 1; attempt++) {
    try {
      return await fn(attempt)
    } catch (err) {
      lastError = err
      if (attempt <= options.retries) await sleep(options.delayMs)
    }
  }
  throw lastError
}

export async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  if (limit < 1) throw new RangeError("limit must be at least 1")
  const results = new Array<R>(items.length)
  let next = 0
  // 每个 worker 不断领取下一个下标。JS 是单线程的，next++ 不会被两个 worker 同时执行
  const worker = async () => {
    while (next < items.length) {
      const index = next++
      results[index] = await fn(items[index], index)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}
