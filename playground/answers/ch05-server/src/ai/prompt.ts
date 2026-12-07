export interface ClipContext {
  title: string;
  url?: string;
  content: string;
}

export const MAX_CONTEXT_CHARS = 8000;

/** 把剪藏内容拼成 system 提示词。逻辑来自插件原来的 background/ports/chat.ts。 */
export function buildSystemPrompt(clip: ClipContext): string {
  const content =
    clip.content.length > MAX_CONTEXT_CHARS
      ? `${clip.content.slice(0, MAX_CONTEXT_CHARS)}...[内容过长已截断]`
      : clip.content;
  return [
    '你是一个阅读助手。请基于下面这篇剪藏的内容回答用户的问题；内容里没有的信息，直接说不知道。',
    '',
    `标题：${clip.title}`,
    ...(clip.url ? [`链接：${clip.url}`] : []),
    '',
    '正文：',
    content,
  ].join('\n');
}
