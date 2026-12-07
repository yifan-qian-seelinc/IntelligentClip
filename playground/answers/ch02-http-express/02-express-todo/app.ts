import express, { type ErrorRequestHandler, type Express, type RequestHandler } from "express"
import { z } from "zod"

import type { TodoStore } from "./store"

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown
  ) {
    super(message)
  }
}

export type AppOptions = {
  store: TodoStore
  corsOrigins?: string[]
}

const title = z.string().trim().min(1).max(200)

const createSchema = z.object({ title, done: z.boolean().optional() })

const patchSchema = z
  .object({ title: title.optional(), done: z.boolean().optional() })
  .refine((v) => v.title !== undefined || v.done !== undefined, "至少要提供 title 或 done 其中一个")

const listSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  // 不能用 z.coerce.boolean()：它会把任何非空字符串（包括 "false"）都转成 true
  done: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional()
})

function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data)
  if (!result.success) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "请求参数不合法",
      result.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }))
    )
  }
  return result.data
}

const notFound = () => new ApiError(404, "NOT_FOUND", "Todo not found")

export function createApp({ store, corsOrigins = [] }: AppOptions): Express {
  const app = express()

  const cors: RequestHandler = (req, res, next) => {
    const origin = req.headers.origin
    if (origin && corsOrigins.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin)
      res.setHeader("Vary", "Origin")
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS")
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization")
      res.setHeader("Access-Control-Max-Age", "600")
    }
    if (req.method === "OPTIONS") {
      res.status(204).end()
      return
    }
    next()
  }

  app.use(cors)
  app.use(express.json({ limit: "10kb" }))

  app.get("/todos", async (req, res) => {
    const query = parse(listSchema, req.query)
    const { items, total } = await store.list(query)
    res.json({ items, total, page: query.page, pageSize: query.pageSize })
  })

  app.post("/todos", async (req, res) => {
    const input = parse(createSchema, req.body)
    res.status(201).json(await store.create(input))
  })

  app.get("/todos/:id", async (req, res) => {
    const todo = await store.get(req.params.id)
    if (!todo) throw notFound()
    res.json(todo)
  })

  app.patch("/todos/:id", async (req, res) => {
    const patch = parse(patchSchema, req.body)
    const todo = await store.update(req.params.id, patch)
    if (!todo) throw notFound()
    res.json(todo)
  })

  app.delete("/todos/:id", async (req, res) => {
    if (!(await store.remove(req.params.id))) throw notFound()
    res.status(204).end()
  })

  app.use((req, _res, next) => {
    next(new ApiError(404, "NOT_FOUND", `Route ${req.method} ${req.path} not found`))
  })

  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof ApiError) {
      res.status(err.status).json({
        error: { code: err.code, message: err.message, ...(err.details === undefined ? {} : { details: err.details }) }
      })
      return
    }
    if (err?.type === "entity.parse.failed") {
      res.status(400).json({ error: { code: "INVALID_JSON", message: "请求体不是合法的 JSON" } })
      return
    }
    if (err?.type === "entity.too.large") {
      res.status(413).json({ error: { code: "PAYLOAD_TOO_LARGE", message: "请求体太大" } })
      return
    }
    console.error(err)
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Internal server error" } })
  }
  app.use(errorHandler)

  return app
}
