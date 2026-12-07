# 1.7 Stream：答案

## 怎样算做对了

`pnpm s1 07` 的 7 个测试全部通过。标准答案：[index.ts](./index.ts)

## 常见错误

| 写法 | 结果 |
| --- | --- |
| `countLines` 里每个 chunk 用 `split("\n").length` 累加 | 一行被拆到两个 chunk 里时会多算一行，测试“chunk 边界落在行中间”失败 |
| 只数 `\n` 的个数 | 最后一行没有换行符时会少算一行 |
| 只数 `\n` 的个数再加 1 | 以换行结尾时会多算一行，空流会得到 1 |
| `createUpperCaseTransform` 里直接 `chunk.toString()` | 英文没问题，所以测试能通过；但一个汉字（3 个字节）被拆到两个 chunk 里时会变成乱码。标准答案用 `StringDecoder` 处理这种情况 |
| `copyWithProgress` 用 `src.pipe(dest)` | `.pipe()` 出错时不会自动关闭其他流，也不会把错误传给你，测试“源文件不存在时 reject”失败或卡住 |
| 用 `readFile` 读出来再 `writeFile` | 能通过测试，但没有用到流，文件很大时会把内存撑爆 |

## 讲解

- **为什么 `\n` 可以按字节数**：UTF-8 里多字节字符的每个字节都大于 0x7F，绝不会和 `\n`（0x0A）混淆，所以即使一个汉字被拆开，数换行符也不会出错。但大写转换要处理字符本身，就必须先把完整的字符拼回来。
- **背压**：可写流的 `write()` 返回 false，表示它的内部缓冲区满了。这时应该暂停读取，等 `drain` 事件再继续。不这样做，读得快、写得慢时，数据会全部堆积在内存里。`pipeline` 会自动帮你处理背压。具体的写法见 `../../../exercises/ch01-node-core/milestone-csv-stats/gen-data.ts`。
- **为什么用 `pipeline`**：它做了三件事：处理背压；任何一个流出错，就销毁所有的流，防止文件句柄泄漏；把错误变成 Promise 的 reject。这是 Node 处理流的推荐写法。
- **for await 读流**：可读流实现了异步迭代器，`for await (const chunk of stream)` 是读取流最简单的写法，而且它也会处理背压：循环体没执行完，就不会读下一块。第 5 章读取 OpenAI 的流式响应时，用的也是 `for await`。
