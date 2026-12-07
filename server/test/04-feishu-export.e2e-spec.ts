import request from 'supertest';
import {
  clipInput,
  createTestApp,
  queryDb,
  resetDb,
  signUp,
  waitFor,
  type TestApp,
} from './helpers.js';
import { FEISHU_APP, startMockFeishu } from './mocks/feishu.js';

describe('第 18 周：飞书导出移到后端（BullMQ 队列 + 失败重试）', () => {
  let app: TestApp;
  let feishu: Awaited<ReturnType<typeof startMockFeishu>>;
  let alice: string;
  let bob: string;

  beforeAll(async () => {
    feishu = await startMockFeishu();
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDb();
    alice = await signUp(app, 'alice@example.com');
    bob = await signUp(app, 'bob@example.com');
    feishu.requests.length = 0;
    feishu.state.failRecords = 0;
    feishu.state.nextRecordId = 1;
  });

  afterAll(async () => {
    await app.close();
    await feishu.close();
  });

  const http = () => request(app.getHttpServer());
  const configure = (auth: string, body: object = FEISHU_APP) =>
    http().put('/integrations/feishu').set('Authorization', auth).send(body);
  const newClip = async (auth: string) =>
    (await http().post('/clips').set('Authorization', auth).send(clipInput()).expect(201)).body;
  const exportClip = (auth: string, id: string) =>
    http().post(`/clips/${id}/export/feishu`).set('Authorization', auth);
  const job = (auth: string, jobId: string) =>
    http().get(`/exports/${jobId}`).set('Authorization', auth);
  const settled = (auth: string, jobId: string) =>
    waitFor(async () => {
      const res = await job(auth, jobId).expect(200);
      return ['completed', 'failed'].includes(res.body.state) && res.body;
    });

  it('保存飞书配置：App Secret 加密存储，任何接口都不返回它', async () => {
    await http().get('/integrations/feishu').set('Authorization', alice).expect(404);

    const expected = {
      appId: FEISHU_APP.appId,
      appToken: FEISHU_APP.appToken,
      tableId: FEISHU_APP.tableId,
      hasSecret: true,
    };
    const saved = await configure(alice).expect(200);
    expect(saved.body).toEqual(expected);
    const got = await http().get('/integrations/feishu').set('Authorization', alice).expect(200);
    expect(got.body).toEqual(expected);

    const rows = await queryDb('SELECT * FROM feishu_integrations');
    expect(rows).toHaveLength(1);
    expect(JSON.stringify(rows)).not.toContain(FEISHU_APP.appSecret);

    // 再保存一次是更新，不是新增
    await configure(alice).expect(200);
    expect(await queryDb('SELECT * FROM feishu_integrations')).toHaveLength(1);

    const bad = await configure(alice, { appId: 'x' }).expect(400);
    expect(bad.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('没配置飞书时不能导出', async () => {
    const clip = await newClip(alice);
    const res = await exportClip(alice, clip.id).expect(400);
    expect(res.body.error.code).toBe('FEISHU_NOT_CONFIGURED');
  });

  it('导出是异步任务：立即返回 202 和任务 id，失败两次后第三次成功', async () => {
    await configure(alice).expect(200);
    const clip = await newClip(alice);
    feishu.state.failRecords = 2;

    const res = await exportClip(alice, clip.id).expect(202);
    expect(res.body).toEqual({ jobId: expect.any(String) });

    const done = await settled(alice, res.body.jobId);
    expect(done).toEqual({
      jobId: res.body.jobId,
      state: 'completed',
      attemptsMade: 3,
      result: { recordId: 'rec_1' },
    });

    const calls = feishu.recordRequests();
    expect(calls).toHaveLength(3);
    const fields = JSON.stringify(calls[2].body.fields);
    expect(fields).toContain(clip.title);
    expect(fields).toContain(clip.url);

    const updated = await http().get(`/clips/${clip.id}`).set('Authorization', alice).expect(200);
    expect(updated.body).toMatchObject({ syncedToFeishu: true, feishuRecordId: 'rec_1' });
  });

  it('一直失败时最多尝试 3 次，任务状态变成 failed', async () => {
    await configure(alice).expect(200);
    const clip = await newClip(alice);
    feishu.state.failRecords = 100;

    const { jobId } = (await exportClip(alice, clip.id).expect(202)).body;
    const done = await settled(alice, jobId);
    expect(done).toMatchObject({ state: 'failed', attemptsMade: 3 });
    expect(done.failedReason).toEqual(expect.any(String));
    expect(feishu.recordRequests()).toHaveLength(3);

    const after = await http().get(`/clips/${clip.id}`).set('Authorization', alice);
    expect(after.body).toMatchObject({ syncedToFeishu: false, feishuRecordId: null });
  });

  it('飞书的 tenant_access_token 要缓存起来，不用每次导出都重新获取', async () => {
    await configure(alice).expect(200);
    for (const url of ['https://e.com/1', 'https://e.com/2']) {
      const clip = (
        await http().post('/clips').set('Authorization', alice).send(clipInput({ url })).expect(201)
      ).body;
      const { jobId } = (await exportClip(alice, clip.id).expect(202)).body;
      expect((await settled(alice, jobId)).state).toBe('completed');
    }
    // 前面的测试可能已经把 token 缓存好了，所以这里是 0 次或 1 次；不缓存的话会是 2 次
    const tokenCalls = feishu.requests.filter((r) => r.path.includes('tenant_access_token'));
    expect(tokenCalls.length).toBeLessThanOrEqual(1);
    expect(feishu.recordRequests()).toHaveLength(2);
  });

  it('不能导出别人的剪藏，也看不到别人的导出任务', async () => {
    await configure(alice).expect(200);
    await configure(bob).expect(200);
    const clip = await newClip(alice);

    await exportClip(bob, clip.id).expect(404);
    const { jobId } = (await exportClip(alice, clip.id).expect(202)).body;
    await job(bob, jobId).expect(404);
    await job(alice, 'no-such-job').expect(404);
    await settled(alice, jobId);
  });
});
