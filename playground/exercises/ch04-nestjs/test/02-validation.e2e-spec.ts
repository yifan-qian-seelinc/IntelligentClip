import request from 'supertest';
import { createTestApp, type TestApp } from './helpers.js';

describe('第 2 步：DTO、管道、异常过滤器', () => {
  let app: TestApp;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const echo = (body: object) =>
    request(app.getHttpServer()).post('/demo/echo').send(body);

  it('POST /demo/echo 返回 200（不是 Nest 默认的 201）', async () => {
    const res = await echo({ message: 'hi', repeat: 3 }).expect(200);
    expect(res.body).toEqual({ result: 'hihihi' });
  });

  it('repeat 可省略，默认 1', async () => {
    expect((await echo({ message: 'hi' })).body).toEqual({ result: 'hi' });
  });

  it.each([
    ['缺少 message', { repeat: 1 }],
    ['message 为空', { message: '' }],
    ['message 超过 100 字符', { message: 'x'.repeat(101) }],
    ['repeat 超出 1-5', { message: 'a', repeat: 6 }],
    ['repeat 不是整数', { message: 'a', repeat: 1.5 }],
    ['多余字段', { message: 'a', admin: true }],
  ])('%s 返回 400 VALIDATION_ERROR', async (_label, body) => {
    const res = await echo(body).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(res.body.error.details)).toBe(true);
    expect(res.body.error.details.length).toBeGreaterThan(0);
  });

  it('ParseIntPipe：路径参数转成数字', async () => {
    const res = await request(app.getHttpServer())
      .get('/demo/items/42')
      .expect(200);
    expect(res.body).toEqual({ id: 42, type: 'number' });
  });

  it('ParseIntPipe：非数字返回 400 VALIDATION_ERROR', async () => {
    const res = await request(app.getHttpServer())
      .get('/demo/items/abc')
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('未知异常返回 500，且不泄露内部信息', async () => {
    const res = await request(app.getHttpServer())
      .get('/demo/boom')
      .expect(500);
    expect(res.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
    });
  });
});
