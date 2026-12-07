/**
 * 插件访问后端的唯一入口。只在 background（service worker）里调用：
 * content script 运行在网页的源下，请求会受网页的 CORS 和 CSP 限制，token 也更容易被网页脚本拿到。
 */
import type { Clip } from "@/lib/clip-db"

export const SERVER_URL = process.env.PLASMO_PUBLIC_SERVER_URL ?? "http://localhost:3000"

const TOKEN_KEY = "serverAccessToken"

export class UnauthorizedError extends Error {
  constructor() {
    super("登录已过期，请在设置页重新登录")
  }
}

export class ServerError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string
  ) {
    super(message)
  }
}

// chrome.storage.local 只有插件自己能读，网页脚本拿不到；但电脑上的其他扩展、恶意软件仍可能读取，所以 token 要有过期时间
export async function getToken(): Promise<string | null> {
  const { [TOKEN_KEY]: token } = await chrome.storage.local.get(TOKEN_KEY)
  return typeof token === "string" ? token : null
}

export async function logout(): Promise<void> {
  await chrome.storage.local.remove(TOKEN_KEY)
}

export async function login(email: string, password: string): Promise<void> {
  const { accessToken } = await request<{ accessToken: string }>("/auth/login", {
    method: "POST",
    body: { email, password },
    auth: false
  })
  await chrome.storage.local.set({ [TOKEN_KEY]: accessToken })
}

async function send(
  path: string,
  { method = "GET", body, auth = true, signal }: { method?: string; body?: unknown; auth?: boolean; signal?: AbortSignal }
): Promise<Response> {
  const headers: Record<string, string> = {}
  if (body !== undefined) headers["Content-Type"] = "application/json"
  if (auth) {
    const token = await getToken()
    if (!token) throw new UnauthorizedError()
    headers.Authorization = `Bearer ${token}`
  }
  const res = await fetch(`${SERVER_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal
  })
  if (res.status === 401 && auth) {
    await logout()
    throw new UnauthorizedError()
  }
  if (!res.ok) {
    const json = await res.json().catch(() => null)
    throw new ServerError(res.status, json?.error?.code ?? "UNKNOWN", json?.error?.message ?? res.statusText)
  }
  return res
}

async function request<T>(path: string, options: Parameters<typeof send>[1] = {}): Promise<T> {
  const res = await send(path, options)
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T)
}

export interface ChatMessage {
  role: "user" | "assistant"
  content: string
}

export interface ClipContext {
  title: string
  url?: string
  content: string
}

/**
 * 调用 POST /ai/chat，每收到一段回复就调用一次 onDelta。
 * fetch 返回的 body 是一个字节流，一个 SSE 事件可能被拆在两次 read() 里，所以要自己按 "\n\n" 切分。
 */
export async function streamChat(
  input: { model?: string; messages: ChatMessage[]; clip?: ClipContext },
  onDelta: (delta: string) => void,
  signal?: AbortSignal
): Promise<void> {
  const res = await send("/ai/chat", { method: "POST", body: input, signal })
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ""
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += value
    let boundary: number
    while ((boundary = buffer.indexOf("\n\n")) !== -1) {
      const event = buffer.slice(0, boundary)
      buffer = buffer.slice(boundary + 2)
      const data = event
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trim())
        .join("\n")
      if (!data) continue
      const payload = JSON.parse(data) as { delta?: string; done?: boolean; error?: string }
      if (payload.error) throw new Error(payload.error)
      if (payload.done) return
      if (payload.delta) onDelta(payload.delta)
    }
  }
  throw new Error("AI 回复意外中断")
}

type ClipInput = Pick<
  Clip,
  "source" | "url" | "title" | "rawTextSnippet" | "rawTextFull" | "summary" | "keyPoints" | "tags" | "rating" | "notes" | "createdAt"
>

/** 只上传后端认识的字段：后端开启了 forbidNonWhitelisted，多一个字段整批都会被拒绝 */
function toClipInput(clip: Clip): ClipInput {
  const { source, url, title, rawTextSnippet, rawTextFull, summary, keyPoints, tags, rating, notes, createdAt } = clip
  return { source, url, title, rawTextSnippet, rawTextFull, summary, keyPoints, tags, rating, notes, createdAt }
}

const SYNC_BATCH = 100

/** 把本地所有剪藏按 100 条一批上传，返回累计的新增和更新数量。 */
export async function syncAllClips(clips: Clip[]): Promise<{ created: number; updated: number }> {
  const total = { created: 0, updated: 0 }
  for (let i = 0; i < clips.length; i += SYNC_BATCH) {
    const batch = clips.slice(i, i + SYNC_BATCH).map(toClipInput)
    const result = await request<{ created: number; updated: number }>("/clips/sync", {
      method: "POST",
      body: { clips: batch }
    })
    total.created += result.created
    total.updated += result.updated
  }
  return total
}

export interface ExportJob {
  jobId: string
  state: string
  attemptsMade: number
  result?: { recordId: string }
  failedReason?: string
}

/** 提交导出任务后轮询状态，直到成功或失败。服务端负责重试，插件只需要等。 */
export async function exportClipToFeishu(serverClipId: string, { interval = 1000, timeout = 60_000 } = {}): Promise<ExportJob> {
  const { jobId } = await request<{ jobId: string }>(`/clips/${serverClipId}/export/feishu`, { method: "POST" })
  const deadline = Date.now() + timeout
  for (;;) {
    const job = await request<ExportJob>(`/exports/${jobId}`)
    if (job.state === "completed" || job.state === "failed") return job
    if (Date.now() > deadline) throw new Error("导出超时，可以稍后在历史记录里查看结果")
    await new Promise((r) => setTimeout(r, interval))
  }
}
