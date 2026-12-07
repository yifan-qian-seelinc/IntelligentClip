# 1.8 里程碑：CSV 统计工具：答案

## 怎样算做对了

1. `pnpm s1 milestone` 的 8 个测试全部通过。
2. 用示例文件运行，输出至少要包含标了“必须有”的三行，测试会检查它们（其他行的格式可以自由发挥，内存和耗时每次运行都会不一样）：

   ```text
   $ pnpm s1:csv exercises/ch01-node-core/milestone-csv-stats/fixtures/orders.csv
   rows: 5                ← 必须有
   invalidRows: 2
   totalAmount: 30.00
   topCategory: book      ← 必须有
     book: 3 orders, 20.00
     music: 2 orders, 10.00
   time: 3 ms
   peak memory: 59 MB     ← 必须有，而且是整数
   ```

3. 用 100 万行数据压测，`peak memory` 要明显低于整体读入的写法。下面是标准答案在一台 M 系列 Mac 上的实测数据（36 MB 的文件）：

   | 写法 | 峰值内存 | 耗时 |
   | --- | --- | --- |
   | readline 逐行读取（标准答案） | 92 MB | 305 ms |
   | `readFileSync` 整体读入，再 `split("\n")` | 244 MB | 242 ms |

   整体读入的写法稍微快一点，但内存会随文件大小线性增长：文件到 2 GB 时会直接崩溃。逐行读取的内存基本不变，主要是 Node 本身的开销。

4. 退出码：`pnpm s1:csv; echo $?` 输出 2，`pnpm s1:csv nope.csv; echo $?` 输出 1。

标准答案：[stats.ts](./stats.ts)、[cli.ts](./cli.ts)

## 常见错误

| 写法 | 结果 |
| --- | --- |
| 金额直接用浮点数累加 | 100 万行累加后会出现 `249970449.49999997` 这样的误差。标准答案先换算成“分”，用整数累加，最后再除以 100 |
| `Number(amount)` 后只检查 `isNaN` | `Number("")` 是 0，空金额会被当成有效的 0 元订单 |
| 没有 `trim()` | Windows 换行符 `\r\n` 留下的 `\r` 会让最后一列多一个字符；分类名前后的空格会让同一个分类被统计成两个 |
| 没设置 `crlfDelay: Infinity` | `\r` 和 `\n` 恰好被拆到两个 chunk 里时，会多出一个空行 |
| 把空行计入 invalidRows | 题目要求空行直接跳过，文件末尾通常都会有一个空行 |
| `cli.ts` 里 `process.exit(code)` | 在 stdout 被管道接收时，可能还没输出完进程就退出了。设置 `process.exitCode` 让进程自然退出才是安全的 |
| 先用 `existsSync` 检查文件存在，再打开 | 能通过测试，但检查和打开之间文件可能被删掉（这种问题叫 TOCTOU）。标准答案直接打开，再根据 `ENOENT` 错误码判断 |

## 讲解

- **为什么 rss 只是“估算”**：`rss` 是整个进程占用的物理内存，包括 V8 堆、Buffer、Node 自身的代码。想精确地只看 JS 对象，要看 `heapUsed`。标准答案每 20 毫秒采样一次 rss 并记录最大值，比只在结束时读一次更接近真正的峰值。
- **stdout 和 stderr**：统计结果写 stdout，错误信息写 stderr。这样用户执行 `pnpm s1:csv a.csv > result.txt` 时，结果进文件，错误仍然显示在终端上。
- **退出码约定**：0 表示成功，1 表示运行时出错，2 表示用法错误，这是 Unix 命令行工具的惯例。脚本和 CI 依靠退出码判断命令是否成功。
- **这道题和后端有什么关系**：第 5 章导入用户的大批量剪藏数据、导出报表，都会遇到同样的问题，“不能一次全读进内存”是后端开发的基本功。
