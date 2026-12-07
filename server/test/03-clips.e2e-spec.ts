import request from 'supertest';
import { clipInput, createTestApp, resetDb, signUp, type TestApp } from './helpers.js';

describe('第 16-17 周：剪藏数据云同步', () => {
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
    http().post('/clips').set('Authorization', auth).send(body);
  const list = (auth: string, query = '') =>
    http().get(`/clips${query}`).set('Authorization', auth);

  it('所有 /clips 接口都要登录', async () => {
    const id = '00000000-0000-4000-8000-000000000000';
    for (const res of [
      await http().get('/clips'),
      await http().post('/clips').send(clipInput()),
      await http().post('/clips/sync').send({ clips: [] }),
      await http().get(`/clips/${id}`),
      await http().patch(`/clips/${id}`).send({ title: 'x' }),
      await http().delete(`/clips/${id}`),
    ]) {
      expect(res.status).toBe(401);
    }
  });

  it('创建剪藏：返回的字段和插件的 Clip 类型对齐，时间用毫秒时间戳', async () => {
    const res = await create(alice, clipInput({ createdAt: 1_700_000_000_000 })).expect(201);
    expect(res.body).toEqual({
      id: expect.any(String),
      source: 'webpage',
      url: 'https://example.com/a',
      title: '一篇文章',
      rawTextSnippet: '文章开头的一段文字',
      rawTextFull: null,
      summary: '这篇文章讲了什么',
      keyPoints: ['要点一', '要点二'],
      tags: ['node'],
      rating: null,
      notes: null,
      createdAt: 1_700_000_000_000,
      updatedAt: expect.any(Number),
      syncedToFeishu: false,
      feishuRecordId: null,
    });

    const noTime = await create(alice, clipInput({ url: 'https://example.com/b' })).expect(201);
    expect(Math.abs(noTime.body.createdAt - Date.now())).toBeLessThan(60_000);
  });

  it('参数校验', async () => {
    for (const body of [
      clipInput({ source: 'twitter' }),
      clipInput({ title: '' }),
      clipInput({ url: undefined }),
      clipInput({ rating: 6 }),
      clipInput({ tags: 'node' }),
      clipInput({ keyPoints: [1, 2] }),
    ]) {
      const res = await create(alice, body).expect(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }
  });

  it('同一个用户不能重复收藏同一个 url，不同用户互不影响', async () => {
    await create(alice, clipInput()).expect(201);
    const dup = await create(alice, clipInput({ title: '换个标题' })).expect(409);
    expect(dup.body.error.code).toBe('CONFLICT');
    await create(bob, clipInput()).expect(201);
  });

  it('查询、修改、删除', async () => {
    const clip = (await create(alice, clipInput())).body;

    await http().get(`/clips/${clip.id}`).set('Authorization', alice).expect(200, clip);

    const patched = await http()
      .patch(`/clips/${clip.id}`)
      .set('Authorization', alice)
      .send({ title: '新标题', tags: ['nest', 'node'], rating: 5, notes: '值得再看' })
      .expect(200);
    expect(patched.body).toEqual({
      ...clip,
      title: '新标题',
      tags: ['nest', 'node'],
      rating: 5,
      notes: '值得再看',
      updatedAt: expect.any(Number),
    });
    expect(patched.body.updatedAt).toBeGreaterThanOrEqual(clip.updatedAt);

    // url 是剪藏的身份标识，不允许修改：要么返回 400，要么忽略这个字段
    await http()
      .patch(`/clips/${clip.id}`)
      .set('Authorization', alice)
      .send({ url: 'https://evil.example.com' });
    const after = await http().get(`/clips/${clip.id}`).set('Authorization', alice);
    expect(after.body.url).toBe(clip.url);

    await http().delete(`/clips/${clip.id}`).set('Authorization', alice).expect(204);
    await http().get(`/clips/${clip.id}`).set('Authorization', alice).expect(404);
  });

  it('看不到也改不了别人的剪藏', async () => {
    const clip = (await create(alice, clipInput())).body;
    await http().get(`/clips/${clip.id}`).set('Authorization', bob).expect(404);
    await http()
      .patch(`/clips/${clip.id}`)
      .set('Authorization', bob)
      .send({ title: 'hacked' })
      .expect(404);
    await http().delete(`/clips/${clip.id}`).set('Authorization', bob).expect(404);
    expect((await list(bob)).body.total).toBe(0);
    await http().get(`/clips/${clip.id}`).set('Authorization', alice).expect(200, clip);
  });

  it('id 不是 uuid 时返回 400', async () => {
    const res = await http().get('/clips/123').set('Authorization', alice).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('分页：按 createdAt 从新到旧排序', async () => {
    for (let i = 1; i <= 25; i++) {
      await create(
        alice,
        clipInput({ url: `https://example.com/${i}`, title: `第 ${i} 篇`, createdAt: 1_700_000_000_000 + i }),
      ).expect(201);
    }
    const first = await list(alice).expect(200);
    expect(first.body).toMatchObject({ total: 25, page: 1, pageSize: 20 });
    expect(first.body.items).toHaveLength(20);
    expect(first.body.items[0].title).toBe('第 25 篇');

    const page2 = await list(alice, '?page=2&pageSize=10').expect(200);
    expect(page2.body).toMatchObject({ total: 25, page: 2, pageSize: 10 });
    expect(page2.body.items.map((c: { title: string }) => c.title)).toEqual(
      Array.from({ length: 10 }, (_, i) => `第 ${15 - i} 篇`),
    );

    for (const q of ['?pageSize=101', '?page=0', '?page=abc']) {
      expect((await list(alice, q)).status).toBe(400);
    }
  });

  it('搜索和筛选：关键词不区分大小写，匹配标题、摘要或正文片段', async () => {
    await create(alice, clipInput({ url: 'https://e.com/1', title: 'Node 事件循环', tags: ['node'] }));
    await create(
      alice,
      clipInput({ url: 'https://e.com/2', title: 'React hooks', summary: '和 node 没关系', tags: ['react'] }),
    );
    await create(
      alice,
      clipInput({
        url: 'https://e.com/3',
        title: '一个视频',
        summary: '',
        rawTextSnippet: '讲 NODE streams',
        source: 'youtube',
        tags: ['video', 'node'],
      }),
    );
    await create(alice, clipInput({ url: 'https://e.com/4', title: '无关', summary: '', rawTextSnippet: '', tags: [] }));
    await create(bob, clipInput({ url: 'https://e.com/5', title: 'Node 是 bob 的' }));

    const titles = async (q: string) =>
      ((await list(alice, q).expect(200)).body.items as { title: string }[])
        .map((c) => c.title)
        .sort();

    expect(await titles('?q=NODE')).toEqual(['Node 事件循环', 'React hooks', '一个视频'].sort());
    expect(await titles('?source=youtube')).toEqual(['一个视频']);
    expect(await titles('?tag=node')).toEqual(['Node 事件循环', '一个视频'].sort());
    expect(await titles('?q=node&tag=react')).toEqual(['React hooks']);
    expect((await list(alice, '?source=twitter')).status).toBe(400);
  });

  it('批量同步：插件把本地剪藏一次性上传，按 url 新增或更新', async () => {
    const sync = (clips: object[]) =>
      http().post('/clips/sync').set('Authorization', alice).send({ clips });

    const first = await sync([
      clipInput({ url: 'https://e.com/1', title: '一' }),
      clipInput({ url: 'https://e.com/2', title: '二' }),
      clipInput({ url: 'https://e.com/3', title: '三' }),
    ]).expect(200);
    expect(first.body).toEqual({ created: 3, updated: 0 });

    const second = await sync([
      clipInput({ url: 'https://e.com/2', title: '二（改过）' }),
      clipInput({ url: 'https://e.com/4', title: '四' }),
    ]).expect(200);
    expect(second.body).toEqual({ created: 1, updated: 1 });

    const all = (await list(alice)).body;
    expect(all.total).toBe(4);
    expect(all.items.map((c: { title: string }) => c.title).sort()).toEqual(
      ['一', '二（改过）', '三', '四'].sort(),
    );
    expect((await list(bob)).body.total).toBe(0);
  });

  it('批量同步：有一条不合法就整批拒绝，最多 100 条', async () => {
    const sync = (clips: object[]) =>
      http().post('/clips/sync').set('Authorization', alice).send({ clips });

    const bad = await sync([clipInput({ url: 'https://e.com/1' }), clipInput({ url: 'https://e.com/2', source: 'nope' })]).expect(400);
    expect(bad.body.error.code).toBe('VALIDATION_ERROR');
    expect((await list(alice)).body.total).toBe(0);

    const tooMany = Array.from({ length: 101 }, (_, i) => clipInput({ url: `https://e.com/${i}` }));
    await sync(tooMany).expect(400);
    await sync([]).expect(400);
  });
});
