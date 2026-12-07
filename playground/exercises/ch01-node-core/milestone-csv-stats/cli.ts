import { computeStats } from "./stats"

/**
 * 命令行入口：pnpm s1:csv <文件路径>
 * argv 就是 process.argv：argv[0] 是 node，argv[1] 是本文件，argv[2] 才是用户传的参数。
 * 返回值会作为进程退出码。
 *
 * 要求：
 * - 没有传路径：在 stderr 打印用法 "Usage: csv-stats <file>"，退出码 2
 * - 文件不存在：在 stderr 打印包含 "File not found" 的信息，退出码 1
 * - 成功：用流读取文件交给 computeStats，在 stdout 打印统计结果
 *   （格式自由，但要包含 "rows: 数字" 和 "topCategory: 分类" 两行），
 *   最后再打印一行 "peak memory: xx MB"（用 process.memoryUsage().rss 估算），退出码 0
 */
async function main(argv: string[]): Promise<number> {
  throw new Error("TODO")
}

main(process.argv).then((code) => {
  process.exitCode = code
})
