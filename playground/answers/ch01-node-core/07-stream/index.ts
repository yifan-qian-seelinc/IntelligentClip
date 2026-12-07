import { createReadStream, createWriteStream } from "node:fs"
import { Transform, type Readable } from "node:stream"
import { pipeline } from "node:stream/promises"
import { StringDecoder } from "node:string_decoder"

export async function countLines(input: Readable): Promise<number> {
  let newlines = 0
  let lastChar = ""
  for await (const chunk of input) {
    const text = typeof chunk === "string" ? chunk : Buffer.from(chunk).toString("utf8")
    if (text.length === 0) continue
    newlines += text.split("\n").length - 1
    lastChar = text[text.length - 1]
  }
  if (lastChar === "") return 0
  return lastChar === "\n" ? newlines : newlines + 1
}

export function createUpperCaseTransform(): Transform {
  // 一个汉字在 UTF-8 里占 3 个字节，可能被拆到两个 chunk 里，StringDecoder 会把不完整的字节留到下一次
  const decoder = new StringDecoder("utf8")
  return new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      callback(null, decoder.write(chunk).toUpperCase())
    },
    flush(callback) {
      callback(null, decoder.end().toUpperCase())
    }
  })
}

export async function copyWithProgress(
  src: string,
  dest: string,
  onProgress: (bytes: number) => void
): Promise<void> {
  let bytes = 0
  const counter = new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      bytes += chunk.length
      onProgress(bytes)
      callback(null, chunk)
    }
  })
  await pipeline(createReadStream(src), counter, createWriteStream(dest))
}
