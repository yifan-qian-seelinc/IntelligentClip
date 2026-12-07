import { describe, expect, it } from "vitest"

import { loadConfig } from "./index"

describe("03 process 与环境变量", () => {
  it("没有设置时使用默认值", () => {
    expect(loadConfig({})).toEqual({ port: 3000, nodeEnv: "development", openaiApiKey: undefined })
  })

  it("解析 PORT 为数字", () => {
    expect(loadConfig({ PORT: "8080" }).port).toBe(8080)
  })

  it.each(["abc", "0", "70000", "3000.5", ""])("非法 PORT %j 要抛错并指明变量名", (value) => {
    expect(() => loadConfig({ PORT: value })).toThrow(/PORT/)
  })

  it("非法 NODE_ENV 要抛错", () => {
    expect(() => loadConfig({ NODE_ENV: "staging" })).toThrow(/NODE_ENV/)
  })

  it("production 环境必须提供 OPENAI_API_KEY", () => {
    expect(() => loadConfig({ NODE_ENV: "production" })).toThrow(/OPENAI_API_KEY/)
    expect(loadConfig({ NODE_ENV: "production", OPENAI_API_KEY: "sk-x" }).openaiApiKey).toBe("sk-x")
  })
})
