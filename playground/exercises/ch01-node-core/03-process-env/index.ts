export type AppConfig = {
  port: number
  nodeEnv: "development" | "production" | "test"
  openaiApiKey: string | undefined
}

/**
 * 从环境变量（传入的 env 对象，而不是直接读 process.env，方便测试）解析出配置：
 * - PORT：默认 3000；必须是 1-65535 的整数，否则抛错
 * - NODE_ENV：默认 "development"；只能是 development / production / test，否则抛错
 * - OPENAI_API_KEY：可选；但 NODE_ENV 为 production 时必须提供，否则抛错
 * 抛出的错误信息里要包含出问题的变量名，方便排查。
 */
export function loadConfig(env: Record<string, string | undefined>): AppConfig {
  throw new Error("TODO")
}
