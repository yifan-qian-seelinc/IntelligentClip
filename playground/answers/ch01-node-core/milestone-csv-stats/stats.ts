import { createInterface } from "node:readline"
import type { Readable } from "node:stream"

export type CategoryStats = { count: number; total: number }

export type Stats = {
  rows: number
  invalidRows: number
  totalAmount: number
  byCategory: Record<string, CategoryStats>
  topCategory: string | null
}

export async function computeStats(input: Readable): Promise<Stats> {
  // crlfDelay: Infinity 让 \r\n 无论是否被拆到两个 chunk 里，都只算一次换行
  const lines = createInterface({ input, crlfDelay: Infinity })

  let isHeader = true
  let rows = 0
  let invalidRows = 0
  let totalCents = 0
  const categories = new Map<string, { count: number; cents: number }>()

  for await (const raw of lines) {
    const line = raw.trim()
    if (line === "") continue
    if (isHeader) {
      isHeader = false
      continue
    }

    const cols = line.split(",")
    const amountText = cols[3]?.trim() ?? ""
    const amount = Number(amountText)
    if (cols.length !== 5 || amountText === "" || !Number.isFinite(amount)) {
      invalidRows++
      continue
    }

    // 用“分”做整数累加，避免 0.1 + 0.2 这类浮点误差越积越大
    const cents = Math.round(amount * 100)
    const category = cols[2].trim()
    const entry = categories.get(category) ?? { count: 0, cents: 0 }
    entry.count++
    entry.cents += cents
    categories.set(category, entry)
    rows++
    totalCents += cents
  }

  const byCategory: Record<string, CategoryStats> = {}
  let topCategory: string | null = null
  let topCents = -Infinity
  for (const [name, { count, cents }] of categories) {
    byCategory[name] = { count, total: cents / 100 }
    if (cents > topCents) {
      topCents = cents
      topCategory = name
    }
  }

  return { rows, invalidRows, totalAmount: totalCents / 100, byCategory, topCategory }
}
