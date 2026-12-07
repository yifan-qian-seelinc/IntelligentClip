export type AppConfig = {
  port: number
  nodeEnv: "development" | "production" | "test"
  openaiApiKey: string | undefined
}

const NODE_ENVS = ["development", "production", "test"] as const

export function loadConfig(env: Record<string, string | undefined>): AppConfig {
  const rawPort = env.PORT === undefined ? "3000" : env.PORT
  const port = Number(rawPort)
  if (!/^\d+$/.test(rawPort) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT: ${JSON.stringify(rawPort)}, expected an integer between 1 and 65535`)
  }

  const nodeEnv = env.NODE_ENV ?? "development"
  if (!(NODE_ENVS as readonly string[]).includes(nodeEnv)) {
    throw new Error(`Invalid NODE_ENV: ${JSON.stringify(nodeEnv)}, expected one of ${NODE_ENVS.join(", ")}`)
  }

  const openaiApiKey = env.OPENAI_API_KEY || undefined
  if (nodeEnv === "production" && !openaiApiKey) {
    throw new Error("OPENAI_API_KEY is required when NODE_ENV is production")
  }

  return { port, nodeEnv: nodeEnv as AppConfig["nodeEnv"], openaiApiKey }
}
