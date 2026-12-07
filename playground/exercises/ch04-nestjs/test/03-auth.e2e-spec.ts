import request from 'supertest';
import {
  createTestApp,
  PASSWORD,
  queryDb,
  resetDb,
  type TestApp,
} from './helpers.js';

describe('第 3 步：注册、登录、JWT', () => {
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

  const register = (body: object) =>
    request(app.getHttpServer()).post('/auth/register').send(body);
  const login = (body: object) =>
    request(app.getHttpServer()).post('/auth/login').send(body);

  it('注册成功返回 201，响应里没有密码', async () => {
    const res = await register({
      email: 'alice@example.com',
      password: PASSWORD,
    }).expect(201);
    expect(res.body).toEqual({
      id: expect.any(String),
      email: 'alice@example.com',
      role: 'USER',
    });
  });

  it('数据库里存的是 bcrypt 哈希，不是明文', async () => {
    await register({ email: 'alice@example.com', password: PASSWORD });
    const [row] = await queryDb<{ password_hash: string }>(
      'SELECT password_hash FROM users WHERE email = $1',
      ['alice@example.com'],
    );
    expect(row.password_hash).not.toBe(PASSWORD);
    expect(row.password_hash).toMatch(/^\$2[aby]\$/);
  });

  it('邮箱统一转成小写', async () => {
    await register({ email: 'Alice@Example.COM', password: PASSWORD }).expect(
      201,
    );
    await login({ email: 'alice@example.com', password: PASSWORD }).expect(200);
  });

  it('重复注册返回 409 CONFLICT', async () => {
    await register({ email: 'alice@example.com', password: PASSWORD });
    const res = await register({
      email: 'alice@example.com',
      password: PASSWORD,
    }).expect(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it.each([
    ['邮箱格式错误', { email: 'not-an-email', password: PASSWORD }],
    ['密码少于 8 位', { email: 'a@example.com', password: 'short' }],
  ])('%s 返回 400', async (_label, body) => {
    expect((await register(body).expect(400)).body.error.code).toBe(
      'VALIDATION_ERROR',
    );
  });

  it('ADMIN_EMAILS 里的邮箱注册后是 ADMIN', async () => {
    const res = await register({
      email: 'admin@example.com',
      password: PASSWORD,
    });
    expect(res.body.role).toBe('ADMIN');
  });

  it('登录成功返回 accessToken', async () => {
    await register({ email: 'alice@example.com', password: PASSWORD });
    const res = await login({
      email: 'alice@example.com',
      password: PASSWORD,
    }).expect(200);
    expect(res.body).toEqual({ accessToken: expect.any(String) });
    const payload = JSON.parse(
      Buffer.from(res.body.accessToken.split('.')[1], 'base64url').toString(),
    );
    expect(payload).toMatchObject({ sub: expect.any(String), role: 'USER' });
  });

  it('密码错误和用户不存在返回同样的 401（不能让人猜出哪些邮箱注册过）', async () => {
    await register({ email: 'alice@example.com', password: PASSWORD });
    const wrongPassword = await login({
      email: 'alice@example.com',
      password: 'wrong-password',
    }).expect(401);
    const noUser = await login({
      email: 'nobody@example.com',
      password: PASSWORD,
    }).expect(401);
    expect(wrongPassword.body).toEqual(noUser.body);
    expect(wrongPassword.body.error.code).toBe('UNAUTHORIZED');
  });

  it('GET /auth/me 返回当前用户', async () => {
    await register({ email: 'alice@example.com', password: PASSWORD });
    const { body } = await login({
      email: 'alice@example.com',
      password: PASSWORD,
    });
    const res = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${body.accessToken}`)
      .expect(200);
    expect(res.body).toEqual({
      id: expect.any(String),
      email: 'alice@example.com',
      role: 'USER',
    });
  });

  it.each([
    ['没有 token', undefined],
    ['token 无效', 'Bearer not-a-jwt'],
    [
      '签名不对',
      'Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4Iiwicm9sZSI6IkFETUlOIn0.c2lnbmF0dXJl',
    ],
  ])('%s 时 /auth/me 返回 401', async (_label, header) => {
    const req = request(app.getHttpServer()).get('/auth/me');
    if (header) req.set('Authorization', header);
    expect((await req.expect(401)).body.error.code).toBe('UNAUTHORIZED');
  });
});
