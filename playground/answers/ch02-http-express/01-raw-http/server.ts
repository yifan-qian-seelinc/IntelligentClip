import { randomUUID } from "node:crypto"
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http"

type Todo = { id: string; title: string; done: boolean }

const MAX_BODY_BYTES = 10 * 1024

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public headers: Record<string, string> = {}
  ) {
    super(message)
  }
}

function sendJson(res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) {
  const text = JSON.stringify(body)
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(text),
    ...headers
  })
  res.end(text)
}

/** 边读边数字节，超过上限立即报错，不等请求体读完。 */
function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    let tooLarge = false
    req.on("data", (chunk: Buffer) => {
      if (tooLarge) return
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        tooLarge = true
        reject(new HttpError(413, "Request body too large", { Connection: "close" }))
        return
      }
      chunks.push(chunk)
    })
    req.on("end", () => {
      if (!tooLarge) resolve(Buffer.concat(chunks).toString("utf8"))
    })
    req.on("error", reject)
  })
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const text = await readBody(req)
  try {
    return JSON.parse(text)
  } catch {
    throw new HttpError(400, "Invalid JSON")
  }
}

const methodNotAllowed = (allow: string) =>
  new HttpError(405, "Method not allowed", { Allow: allow })

export function createTodoServer(): Server {
  const todos = new Map<string, Todo>()

  async function handle(req: IncomingMessage, res: ServerResponse) {
    const { pathname } = new URL(req.url ?? "/", "http://localhost")
    const method = req.method ?? "GET"

    if (pathname === "/health") {
      if (method !== "GET") throw methodNotAllowed("GET")
      return sendJson(res, 200, { status: "ok" })
    }

    if (pathname === "/todos") {
      if (method === "GET") return sendJson(res, 200, [...todos.values()])
      if (method === "POST") {
        const body = await readJson(req)
        const title = (body as { title?: unknown } | null)?.title
        if (typeof title !== "string" || title.trim() === "") {
          throw new HttpError(400, "title must be a non-empty string")
        }
        const todo: Todo = { id: randomUUID(), title: title.trim(), done: false }
        todos.set(todo.id, todo)
        return sendJson(res, 201, todo)
      }
      throw methodNotAllowed("GET, POST")
    }

    const match = /^\/todos\/([^/]+)$/.exec(pathname)
    if (match) {
      if (method !== "GET") throw methodNotAllowed("GET")
      const todo = todos.get(decodeURIComponent(match[1]))
      if (!todo) throw new HttpError(404, "Todo not found")
      return sendJson(res, 200, todo)
    }

    throw new HttpError(404, "Not found")
  }

  return createServer((req, res) => {
    handle(req, res).catch((err: unknown) => {
      if (err instanceof HttpError) {
        sendJson(res, err.status, { error: err.message }, err.headers)
      } else {
        console.error(err)
        sendJson(res, 500, { error: "Internal server error" })
      }
    })
  })
}

// 直接运行本文件时启动服务：pnpm s2:raw，然后用 curl 或 Postman 访问 http://localhost:3000
if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT ?? 3000)
  createTodoServer().listen(port, () => console.log(`listening on http://localhost:${port}`))
}
