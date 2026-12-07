# 1.7 Stream

所属：第 1 章第 15-16 天，约 2 小时。

## 读什么

1. [Node 入门：How to use streams](https://nodejs.org/en/learn/modules/how-to-use-streams)。
2. [Node 入门：Backpressuring in Streams](https://nodejs.org/en/learn/modules/backpressuring-in-streams)：读到 "Lifecycle of .pipe()" 为止。
3. [Node 文档：Stream](https://nodejs.org/api/stream.html)：读 "API for stream consumers" 下的 "Readable streams" 和 "readable[Symbol.asyncIterator]()"、[stream.pipeline](https://nodejs.org/api/stream.html#streampipelinesource-transforms-destination-options)，以及 "API for stream implementers" 下的 "Implementing a transform stream"。
4. [Node 文档：Buffer](https://nodejs.org/api/buffer.html)：只读开头的概述和 "Buffers and character encodings"。

## 怎么学

1. 第 15 天写 `countLines`：测试会故意把一行拆到两个 chunk 里，所以只数 chunk 里的 `\n` 是不够的，还要处理最后一行。
2. 第 16 天写 `createUpperCaseTransform` 和 `copyWithProgress`。然后读一遍 `../milestone-csv-stats/gen-data.ts`，看它是怎么处理 `write()` 返回 false 的。

## 题目

| 题 | 要写的函数 | 对应的测试 |
| --- | --- | --- |
| 1 | `countLines` | chunk 边界落在行中间、以换行结尾、空流、Buffer chunk |
| 2 | `createUpperCaseTransform` | 把文本转成大写 |
| 3 | `copyWithProgress` | 复制文件并报告累计字节数、源文件不存在时 reject |

## 做完之后

对照 [答案](../../../answers/ch01-node-core/07-stream/ANSWER.md)。
