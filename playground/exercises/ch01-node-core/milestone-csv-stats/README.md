# 1.8 里程碑：CSV 统计命令行工具

所属：第 1 章第 17-20 天，约 4 小时。把这一章学的 fs、Stream、process 串起来，做一个真正能用的命令行工具。

## 读什么

1. [Node 文档：readline 的逐行读文件示例](https://nodejs.org/api/readline.html#example-read-file-stream-line-by-line)。
2. [Node 文档：process.memoryUsage()](https://nodejs.org/api/process.html#processmemoryusage)：弄清楚 `rss` 和 `heapUsed` 的区别。
3. [Node 入门：Output to the command line](https://nodejs.org/en/learn/command-line/output-to-the-command-line-using-nodejs)：stdout 和 stderr 的区别。

## 怎么学

1. 第 17 天：读 `stats.ts` 的注释和 `fixtures/orders.csv`，先在纸上算出示例文件的统计结果，再动手写代码。
2. 第 18 天：处理边界情况：只有表头、Windows 换行符 `\r\n`、列数不对、金额不是数字、浮点数精度。
3. 第 19 天：写 `cli.ts`。这里的约定是：用法错误退出码为 2，运行出错退出码为 1。
4. 第 20 天：压测：

```bash
pnpm s1:gen-csv
pnpm s1:csv exercises/ch01-node-core/milestone-csv-stats/orders.local.csv
```

   然后把 `computeStats` 临时改成 `readFile` 整个读进来再 `split("\n")`，对比两种写法的 `peak memory`。

## 题目

| 题 | 要写的内容 | 对应的测试 |
| --- | --- | --- |
| 1 | `computeStats` | 统计示例文件、只有表头、Windows 换行符、一行被拆到多个 chunk、20 万行不卡死 |
| 2 | `cli.ts` 的 `main` | 成功时输出统计并以 0 退出、没传参数时退出码 2、文件不存在时退出码 1 |

## 做完之后

对照 [答案](../../../answers/ch01-node-core/milestone-csv-stats/ANSWER.md)，里面有示例输出和内存对比的参考数据。
