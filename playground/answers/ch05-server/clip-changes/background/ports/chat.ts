import { streamChat, UnauthorizedError, type ChatMessage, type ClipContext } from "@/lib/server-api"

import type { PlasmoMessaging } from "@plasmohq/messaging"

/** 把 YouTube 字幕的 events 结构拼成纯文本。 */
function transcriptText(transcript: any): string {
  return (
    transcript?.events
      ?.filter((x: { segs?: unknown }) => x.segs)
      ?.map((x: { segs: { utf8: string }[] }) => x.segs.map((y) => y.utf8).join(" "))
      ?.join(" ")
      ?.replace(/[\u200B-\u200D\uFEFF]/g, "")
      ?.replace(/\s+/g, " ") ?? ""
  )
}

/** 提示词的拼接已经搬到了服务器，插件只负责把剪藏内容交给后端。 */
function toClipContext(context: any): ClipContext | undefined {
  const title = context?.metadata?.title
  if (!title) return undefined
  const content = context.rawText || context.summary || transcriptText(context.transcript)
  return { title, url: context.metadata?.url, content }
}

const handler: PlasmoMessaging.PortHandler = async (req, res) => {
  const safeSend = (data: unknown) => {
    try {
      res.send(data)
    } catch {
      // 面板已经关闭，端口断开了
    }
  }

  const messages: ChatMessage[] = (req.body.messages ?? []).filter(
    (m: ChatMessage) => m.role === "user" || m.role === "assistant"
  )

  // 前端期望每次收到的是累积的全文，而服务器推的是增量，所以在这里累加
  let cumulative = ""
  try {
    await streamChat({ model: req.body.model, messages, clip: toClipContext(req.body.context) }, (delta) => {
      cumulative += delta
      safeSend({ message: cumulative, error: null, isEnd: false })
    })
    safeSend({ message: "END", error: null, isEnd: true })
  } catch (error) {
    const message =
      error instanceof UnauthorizedError
        ? error.message
        : error instanceof Error
          ? error.message
          : "Something went wrong"
    safeSend({ error: message, message: null, isEnd: true })
  }
}

export default handler
