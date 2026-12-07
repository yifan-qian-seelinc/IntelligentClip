import request from 'supertest';
import { createTestApp, resetDb, signUp, type TestApp } from './helpers.js';

describe('第 5 步：基于角色的权限控制', () => {
  let app: TestApp;
  let admin: string;
  let alice: string;

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDb();
    admin = await signUp(app, 'admin@example.com');
    alice = await signUp(app, 'alice@example.com');
    await request(app.getHttpServer())
      .post('/todos')
      .set('Authorization', alice)
      .send({ title: 'a' });
    await request(app.getHttpServer())
      .post('/todos')
      .set('Authorization', alice)
      .send({ title: 'b' });
  });

  afterAll(async () => {
    await app.close();
  });

  it('管理员可以查看所有用户及其 todo 数量，按邮箱排序', async () => {
    const res = await request(app.getHttpServer())
      .get('/admin/users')
      .set('Authorization', admin)
      .expect(200);
    expect(res.body).toEqual([
      {
        id: expect.any(String),
        email: 'admin@example.com',
        role: 'ADMIN',
        todoCount: 0,
      },
      {
        id: expect.any(String),
        email: 'alice@example.com',
        role: 'USER',
        todoCount: 2,
      },
    ]);
  });

  it('普通用户访问返回 403 FORBIDDEN', async () => {
    const res = await request(app.getHttpServer())
      .get('/admin/users')
      .set('Authorization', alice)
      .expect(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('未登录返回 401', async () => {
    await request(app.getHttpServer()).get('/admin/users').expect(401);
  });
});
