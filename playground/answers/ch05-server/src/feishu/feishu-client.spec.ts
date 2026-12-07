import { FeishuApiError, FeishuClient } from './feishu-client.js';

// 不起服务器，直接替换全局的 fetch，记录请求并按顺序返回预设的响应
function mockFetch(...responses: object[]) {
  const calls: { url: string; body: any; auth?: string }[] = [];
  const fetchMock = vi.fn(async (url: URL, init: RequestInit) => {
    calls.push({
      url: url.toString(),
      body: JSON.parse(init.body as string),
      auth: (init.headers as Record<string, string>).Authorization,
    });
    return new Response(JSON.stringify(responses.shift() ?? { code: 500 }));
  });
  vi.stubGlobal('fetch', fetchMock);
  return calls;
}

const tokenOk = { code: 0, tenant_access_token: 'tok', expire: 7200 };
const recordOk = { code: 0, data: { record: { record_id: 'rec_1' } } };
const creds = { appId: 'app', appSecret: 'secret' };
const table = { appToken: 'base', tableId: 'tbl' };

describe('FeishuClient', () => {
  let now = 0;
  const client = () => new FeishuClient('https://feishu.test', () => now);

  beforeEach(() => {
    now = 1_000_000;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('先换 token 再新增记录，返回 record_id', async () => {
    const calls = mockFetch(tokenOk, recordOk);
    await expect(client().createRecord(creds, table, { 标题: 't' })).resolves.toBe('rec_1');
    expect(calls[0].body).toEqual({ app_id: 'app', app_secret: 'secret' });
    expect(calls[1].url).toBe(
      'https://feishu.test/open-apis/bitable/v1/apps/base/tables/tbl/records',
    );
    expect(calls[1].auth).toBe('Bearer tok');
  });

  it('token 在有效期内复用，快过期时重新获取', async () => {
    const calls = mockFetch(tokenOk, recordOk, recordOk, tokenOk, recordOk);
    const c = client();
    await c.createRecord(creds, table, {});
    await c.createRecord(creds, table, {});
    expect(calls.filter((x) => x.url.includes('tenant_access_token'))).toHaveLength(1);

    now += (7200 - 300) * 1000 + 1;
    await c.createRecord(creds, table, {});
    expect(calls.filter((x) => x.url.includes('tenant_access_token'))).toHaveLength(2);
  });

  it('HTTP 200 但 code 不为 0 时视为失败', async () => {
    mockFetch(tokenOk, { code: 1254290, msg: 'TooManyRequest' });
    await expect(client().createRecord(creds, table, {})).rejects.toBeInstanceOf(
      FeishuApiError,
    );
  });

  it('token 失效时丢掉缓存，下次重新获取', async () => {
    const calls = mockFetch(tokenOk, { code: 99991663, msg: 'Invalid access token' }, tokenOk, recordOk);
    const c = client();
    await expect(c.createRecord(creds, table, {})).rejects.toThrow(/99991663/);
    await c.createRecord(creds, table, {});
    expect(calls.filter((x) => x.url.includes('tenant_access_token'))).toHaveLength(2);
  });
});
