import { describe, expect, it } from "vitest"

import { predictions } from "./predictions"
import { snippets } from "./snippets"

function run(snippet: (log: (label: string) => void) => void): Promise<string[]> {
  return new Promise((resolve) => {
    const logs: string[] = []
    setTimeout(() => {
      snippet((label) => logs.push(label))
      setTimeout(() => resolve(logs), 50)
    }, 0)
  })
}

describe("05 事件循环：预测输出顺序", () => {
  for (const name of Object.keys(snippets)) {
    it(name, async () => {
      expect(predictions[name], `predictions.ts 里还没写 ${name} 的答案`).not.toEqual([])
      expect(predictions[name]).toEqual(await run(snippets[name]))
    })
  }
})
