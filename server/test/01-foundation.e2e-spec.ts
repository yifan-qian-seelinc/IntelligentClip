import request from 'supertest';
import {
  createTestApp,
  PASSWORD,
  queryDb,
  resetDb,
  signUp,
  type TestApp,
} from './helpers.js';

describe('第 13 周：项目骨架（健康检查、统一错误格式、登录）', () => {
  let app: TestApp;

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('GET /health 同时检查数据库和 Redis', async () => {
    const res = await http().get('/health').expect(200);
    expect(res.body).toEqual({
      status: 'ok',
      checks: { database: 'up', redis: 'up' },
    });
  });

  it('不存在的路由返回统一的错误格式', async () => {
    const res = await http().get('/no-such-route').expect(404);
    expect(res.body).toEqual({
      error: { code: 'NOT_FOUND', message: expect.any(String) },
    });
  });

  it('注册、登录、获取当前用户', async () => {
    const reg = await http()
      .post('/auth/register')
      .send({ email: 'alice@example.com', password: PASSWORD })
      .expect(201);
    expect(reg.body).toEqual({
      id: expect.any(String),
      email: 'alice@example.com',
      role: 'USER',
    });

    const auth = await signUp(app, 'bob@example.com');
    const me = await http().get('/auth/me').set('Authorization', auth).expect(200);
    expect(me.body).toEqual({
      id: expect.any(String),
      email: 'bob@example.com',
      role: 'USER',
    });

    const [row] = await queryDb<{ password_hash: string }>(
      'SELECT password_hash FROM users WHERE email = $1',
      ['bob@example.com'],
    );
    expect(row.password_hash).not.toContain(PASSWORD);
  });

  it('重复注册返回 409，参数不合法返回 400', async () => {
    await signUp(app, 'alice@example.com');
    const dup = await http()
      .post('/auth/register')
      .send({ email: 'alice@example.com', password: PASSWORD })
      .expect(409);
    expect(dup.body.error.code).toBe('CONFLICT');

    const bad = await http()
      .post('/auth/register')
      .send({ email: 'not-an-email', password: '123' })
      .expect(400);
    expect(bad.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('没有 token 或 token 无效时返回 401', async () => {
    for (const auth of [undefined, 'Bearer invalid.token.here']) {
      const req = http().get('/auth/me');
      if (auth) req.set('Authorization', auth);
      const res = await req.expect(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    }
  });
});
