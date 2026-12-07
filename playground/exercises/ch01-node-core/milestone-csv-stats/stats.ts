import type { Readable } from "node:stream"

export type CategoryStats = { count: number; total: number }

export type Stats = {
  rows: number
  invalidRows: number
  totalAmount: number
  byCategory: Record<string, CategoryStats>
  topCategory: string | null
}

/**
 * 读取订单 CSV 流并统计。CSV 格式（第一行是表头，字段里没有逗号和引号）：
 *   order_id,date,category,amount,user_id
 *
 * 要求：
 * - 逐行处理，不能把整个文件读进内存（文件可能有几百 MB）
 * - 表头不计入 rows；空行直接跳过，不计入任何统计
 * - 列数不等于 5，或 amount 不是有效数字的行，计入 invalidRows，不参与其他统计
 * - rows 只统计有效行
 * - totalAmount 和每个分类的 total 都保留两位小数
 * - topCategory 是 total 最大的分类；没有有效行时为 null
 * 提示：node:readline 的 createInterface 可以把流按行拆开，并支持 for await。
 */
export async function computeStats(input: Readable): Promise<Stats> {
  throw new Error("TODO")
}
