import type { Readable, Transform } from "node:stream"

/**
 * 统计一个可读流里有多少行（以 "\n" 分隔；最后一行没有换行符也算一行；空流是 0 行）。
 * 注意：一个 chunk 的边界可能落在任意位置，不能假设每个 chunk 都是完整的行。
 * 提示：可读流支持 for await...of。
 */
export async function countLines(input: Readable): Promise<number> {
  throw new Error("TODO")
}

/**
 * 返回一个 Transform 流，把经过它的文本转成大写。
 */
export function createUpperCaseTransform(): Transform {
  throw new Error("TODO")
}

/**
 * 用流把 src 复制到 dest，每读到一块数据就调用 onProgress(累计字节数)。
 * 要用 node:stream/promises 的 pipeline：它会正确处理背压（backpressure）和出错时关闭所有流。
 * src 不存在时返回的 Promise 要 reject。
 */
export async function copyWithProgress(
  src: string,
  dest: string,
  onProgress: (bytes: number) => void
): Promise<void> {
  throw new Error("TODO")
}
