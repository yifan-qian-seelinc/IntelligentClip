import request from 'supertest';
import { createTestApp, resetDb, signUp, type TestApp } from './helpers.js';
import { startMockOpenAI } from './mocks/openai.js';

describe('第 19 周：上线准备（Redis 限流、接口文档）', () => {
  let app: TestApp;
  let ai: Awaited<ReturnType<typeof startMockOpenAI>>;
  let alice: string;
  let bob: string;

  beforeAll(async () => {
    ai = await startMockOpenAI();
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDb();
    alice = await signUp(app, 'alice@example.com');
    bob = await signUp(app, 'bob@example.com');
    ai.requests.length = 0;
  });

  afterAll(async () => {
    await app.close();
    await ai.close();
  });

  const chat = (target: TestApp, auth: string) =>
    request(target.getHttpServer())
      .post('/ai/chat')
      .set('Authorization', auth)
      .send({ messages: [{ role: 'user', content: 'hi' }] });

  it('每个用户每分钟最多调用 AI_RATE_LIMIT 次（测试里是 5 次），超出返回 429', async () => {
    for (let i = 0; i < 5; i++) await chat(app, alice).expect(200);

    const res = await chat(app, alice).expect(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
    const retryAfter = Number(res.headers['retry-after']);
    expect(retryAfter).toBeGreaterThan(0);
    expect(retryAfter).toBeLessThanOrEqual(60);
    expect(ai.requests).toHaveLength(5);

    // 按用户计数，不影响别人
    await chat(app, bob).expect(200);
  });

  it('计数存在 Redis 里：部署多个实例时共享同一个额度', async () => {
    for (let i = 0; i < 5; i++) await chat(app, alice).expect(200);

    const secondInstance = await createTestApp();
    try {
      await chat(secondInstance, alice).expect(429);
    } finally {
      await secondInstance.close();
    }
  });

  it('Swagger 文档覆盖所有业务接口', async () => {
    const res = await request(app.getHttpServer()).get('/docs-json').expect(200);
    const paths = Object.keys(res.body.paths);
    for (const p of [
      '/auth/login',
      '/ai/chat',
      '/clips',
      '/clips/sync',
      '/clips/{id}',
      '/clips/{id}/export/feishu',
      '/exports/{jobId}',
      '/integrations/feishu',
    ]) {
      expect(paths).toContain(p);
    }
  });
});
