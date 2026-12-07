import { createReadStream } from "node:fs"

import { computeStats } from "./stats"

async function main(argv: string[]): Promise<number> {
  const file = argv[2]
  if (!file) {
    console.error("Usage: csv-stats <file>")
    return 2
  }

  let peakRss = process.memoryUsage().rss
  const sampler = setInterval(() => {
    peakRss = Math.max(peakRss, process.memoryUsage().rss)
  }, 20)

  try {
    const started = performance.now()
    const stats = await computeStats(createReadStream(file))
    peakRss = Math.max(peakRss, process.memoryUsage().rss)

    console.log(`rows: ${stats.rows}`)
    console.log(`invalidRows: ${stats.invalidRows}`)
    console.log(`totalAmount: ${stats.totalAmount.toFixed(2)}`)
    console.log(`topCategory: ${stats.topCategory ?? "-"}`)
    for (const [name, { count, total }] of Object.entries(stats.byCategory)) {
      console.log(`  ${name}: ${count} orders, ${total.toFixed(2)}`)
    }
    console.log(`time: ${Math.round(performance.now() - started)} ms`)
    console.log(`peak memory: ${Math.round(peakRss / 1024 / 1024)} MB`)
    return 0
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      console.error(`File not found: ${file}`)
      return 1
    }
    console.error(err)
    return 1
  } finally {
    clearInterval(sampler)
  }
}

main(process.argv).then((code) => {
  process.exitCode = code
})
