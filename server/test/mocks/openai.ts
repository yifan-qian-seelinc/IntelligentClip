import { sendJson, startMock } from './http-mock.js';

/**
 * 模拟一个兼容 OpenAI 的大模型服务，只实现 POST /v1/chat/completions。
 * 流式请求按 OpenAI 的格式返回 SSE：每个 chunk 一行 `data: {...}`，最后是 `data: [DONE]`。
 */
export async function startMockOpenAI() {
  const state = {
    reply: ['你好', '，这是', '总结。'],
    /** 下一次请求返回这个 HTTP 错误码 */
    failWith: null as number | null,
    /** 设置后，发完第一个 chunk 会停在这里，直到 promise 完成 */
    hold: null as Promise<void> | null,
  };

  const mock = await startMock(process.env.OPENAI_BASE_URL!, async (req, res) => {
    if (req.method !== 'POST' || req.path !== '/v1/chat/completions') {
      return sendJson(res, 404, { error: { message: 'not found' } });
    }
    const auth = String(req.headers.authorization ?? '');
    if (state.failWith) {
      const status = state.failWith;
      state.failWith = null;
      return sendJson(res, status, {
        error: {
          message: `Incorrect API key provided: ${auth.replace('Bearer ', '')}`,
          type: 'invalid_request_error',
        },
      });
    }
    const model = req.body?.model;
    const chunk = (delta: object, finish: string | null = null) =>
      `data: ${JSON.stringify({
        id: 'chatcmpl-mock',
        object: 'chat.completion.chunk',
        created: Math.floor(Date.now() / 1000),
        model,
        choices: [{ index: 0, delta, finish_reason: finish }],
      })}\n\n`;

    if (!req.body?.stream) {
      return sendJson(res, 200, {
        id: 'chatcmpl-mock',
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model,
        choices: [
          {
            index: 0,
            message: { role: 'assistant', content: state.reply.join('') },
            finish_reason: 'stop',
          },
        ],
      });
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
    });
    res.write(chunk({ role: 'assistant', content: '' }));
    const [first, ...rest] = state.reply;
    res.write(chunk({ content: first }));
    if (state.hold) await state.hold;
    for (const piece of rest) res.write(chunk({ content: piece }));
    res.write(chunk({}, 'stop'));
    res.end('data: [DONE]\n\n');
  });

  return { ...mock, state };
}
