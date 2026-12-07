import request from 'supertest';
import { createTestApp, resetDb, signUp, type TestApp } from './helpers.js';

describe('第 4 步：带登录的待办事项 API', () => {
  let app: TestApp;
  let alice: string;
  let bob: string;

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDb();
    alice = await signUp(app, 'alice@example.com');
    bob = await signUp(app, 'bob@example.com');
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const create = (auth: string, body: object) =>
    http().post('/todos').set('Authorization', auth).send(body);

  it('所有 /todos 接口都要登录', async () => {
    const id = '00000000-0000-4000-8000-000000000000';
    for (const res of [
      await http().get('/todos'),
      await http().post('/todos').send({ title: 'x' }),
      await http().get(`/todos/${id}`),
      await http().patch(`/todos/${id}`).send({ done: true }),
      await http().delete(`/todos/${id}`),
    ]) {
      expect(res.status).toBe(401);
    }
  });

  it('创建、查询、修改、删除', async () => {
    const created = await create(alice, { title: '  learn nest  ' }).expect(
      201,
    );
    const todo = created.body;
    expect(todo).toEqual({
      id: expect.any(String),
      title: 'learn nest',
      done: false,
      createdAt: expect.any(String),
    });

    await http()
      .get(`/todos/${todo.id}`)
      .set('Authorization', alice)
      .expect(200, todo);

    const patched = await http()
      .patch(`/todos/${todo.id}`)
      .set('Authorization', alice)
      .send({ done: true })
      .expect(200);
    expect(patched.body).toEqual({ ...todo, done: true });

    await http()
      .delete(`/todos/${todo.id}`)
      .set('Authorization', alice)
      .expect(204);
    await http()
      .get(`/todos/${todo.id}`)
      .set('Authorization', alice)
      .expect(404);
  });

  it('列表分页和过滤', async () => {
    for (let i = 1; i <= 5; i++) {
      await create(alice, { title: `t${i}`, done: i % 2 === 0 });
    }
    const page = await http()
      .get('/todos?page=2&pageSize=2')
      .set('Authorization', alice)
      .expect(200);
    expect(page.body).toMatchObject({ total: 5, page: 2, pageSize: 2 });
    expect(page.body.items.map((t: { title: string }) => t.title)).toEqual([
      't3',
      't4',
    ]);

    const done = await http()
      .get('/todos?done=true')
      .set('Authorization', alice);
    expect(done.body.items.map((t: { title: string }) => t.title)).toEqual([
      't2',
      't4',
    ]);
    expect(done.body).toMatchObject({ total: 2, page: 1, pageSize: 20 });
  });

  it.each(['page=0', 'pageSize=101', 'done=maybe'])(
    '非法查询参数 %s 返回 400',
    async (q) => {
      const res = await http()
        .get(`/todos?${q}`)
        .set('Authorization', alice)
        .expect(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    },
  );

  it.each([
    ['缺少 title', {}],
    ['title 为空白', { title: '   ' }],
    ['title 过长', { title: 'x'.repeat(201) }],
    ['多余字段 userId', { title: 'a', userId: 'someone-else' }],
  ])('创建时 %s 返回 400', async (_label, body) => {
    expect((await create(alice, body).expect(400)).body.error.code).toBe(
      'VALIDATION_ERROR',
    );
  });

  it('id 不是 uuid 返回 400', async () => {
    const res = await http()
      .get('/todos/abc')
      .set('Authorization', alice)
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('数据隔离：Bob 看不到、改不了、删不掉 Alice 的 todo（返回 404 而不是 403）', async () => {
    const { body: todo } = await create(alice, { title: 'secret' });

    await http().get(`/todos/${todo.id}`).set('Authorization', bob).expect(404);
    await http()
      .patch(`/todos/${todo.id}`)
      .set('Authorization', bob)
      .send({ done: true })
      .expect(404);
    await http()
      .delete(`/todos/${todo.id}`)
      .set('Authorization', bob)
      .expect(404);

    const bobList = await http().get('/todos').set('Authorization', bob);
    expect(bobList.body).toMatchObject({ items: [], total: 0 });

    await http()
      .get(`/todos/${todo.id}`)
      .set('Authorization', alice)
      .expect(200);
  });
});
