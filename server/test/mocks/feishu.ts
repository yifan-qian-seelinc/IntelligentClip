import { sendJson, startMock } from './http-mock.js';

export const FEISHU_APP = {
  appId: 'cli_test_app',
  appSecret: 'feishu-super-secret-value',
  appToken: 'bascnTestAppToken',
  tableId: 'tblTestTable',
};

/**
 * 模拟飞书开放平台的两个接口：
 * - POST /open-apis/auth/v3/tenant_access_token/internal  用 app_id + app_secret 换 token
 * - POST /open-apis/bitable/v1/apps/:appToken/tables/:tableId/records  新增一条记录
 *
 * 注意飞书的习惯：业务出错时 HTTP 状态码仍然是 200，要看响应里的 code 是不是 0。
 */
export async function startMockFeishu() {
  const state = {
    /** 接下来这么多次新增记录的请求会失败（code 不为 0） */
    failRecords: 0,
    token: 'tenant-token-123',
    nextRecordId: 1,
  };

  const recordsPath = `/open-apis/bitable/v1/apps/${FEISHU_APP.appToken}/tables/${FEISHU_APP.tableId}/records`;

  const mock = await startMock(process.env.FEISHU_BASE_URL!, (req, res) => {
    if (
      req.method === 'POST' &&
      req.path === '/open-apis/auth/v3/tenant_access_token/internal'
    ) {
      const ok =
        req.body?.app_id === FEISHU_APP.appId &&
        req.body?.app_secret === FEISHU_APP.appSecret;
      return ok
        ? sendJson(res, 200, {
            code: 0,
            msg: 'ok',
            tenant_access_token: state.token,
            expire: 7200,
          })
        : sendJson(res, 200, { code: 10014, msg: 'app secret invalid' });
    }
    if (req.method === 'POST' && req.path === recordsPath) {
      if (req.headers.authorization !== `Bearer ${state.token}`) {
        return sendJson(res, 200, { code: 99991663, msg: 'Invalid access token' });
      }
      if (state.failRecords > 0) {
        state.failRecords--;
        return sendJson(res, 200, { code: 1254290, msg: 'TooManyRequest' });
      }
      const recordId = `rec_${state.nextRecordId++}`;
      return sendJson(res, 200, {
        code: 0,
        msg: 'success',
        data: { record: { record_id: recordId, fields: req.body?.fields } },
      });
    }
    sendJson(res, 404, { code: 404, msg: 'not found' });
  });

  return {
    ...mock,
    state,
    recordRequests: () => mock.requests.filter((r) => r.path === recordsPath),
  };
}
