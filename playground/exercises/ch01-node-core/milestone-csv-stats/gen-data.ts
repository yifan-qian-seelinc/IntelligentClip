import { createWriteStream } from "node:fs"
import { once } from "node:events"
import { join } from "node:path"

const rows = Number(process.argv[2] ?? 1_000_000)
const file = join(import.meta.dirname, "orders.local.csv")
const categories = ["book", "music", "video", "game", "food", "travel"]

const out = createWriteStream(file)
out.write("order_id,date,category,amount,user_id\n")

for (let i = 1; i <= rows; i++) {
  const date = new Date(Date.UTC(2026, 0, 1) + (i % 365) * 86_400_000).toISOString().slice(0, 10)
  const category = categories[i % categories.length]
  const amount = i % 9973 === 0 ? "N/A" : ((i * 37) % 50000 / 100).toFixed(2)
  const ok = out.write(`${i},${date},${category},${amount},u${i % 5000}\n`)
  // write 返回 false 说明内部缓冲区满了（背压），要等 drain 事件再继续写，否则内存会暴涨
  if (!ok) await once(out, "drain")
}

out.end()
await once(out, "finish")
console.log(`generated ${rows} rows -> ${file}`)
