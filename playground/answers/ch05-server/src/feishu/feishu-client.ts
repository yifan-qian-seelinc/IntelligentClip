/** 飞书业务出错时 HTTP 状态码通常还是 200，必须看响应里的 code。 */
export class FeishuApiError extends Error {
  constructor(
    readonly code: number,
    message: string,
  ) {
    super(`Feishu API error ${code}: ${message}`);
  }
}

/** token 过期或无效时飞书返回的错误码，遇到时要丢掉缓存 */
const TOKEN_ERRORS = new Set([99991661, 99991663, 99991668]);

/** 提前 5 分钟视为过期，避免拿着马上过期的 token 去请求 */
const EXPIRY_MARGIN_SECONDS = 300;

interface CachedToken {
  token: string;
  expiresAt: number;
}

export class FeishuClient {
  private readonly tokens = new Map<string, CachedToken>();

  constructor(
    private readonly baseUrl: string,
    private readonly now: () => number = Date.now,
  ) {}

  private async call<T>(
    path: string,
    body: unknown,
    token?: string,
  ): Promise<T> {
    const res = await fetch(new URL(path, this.baseUrl), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    const json = (await res.json().catch(() => ({}))) as {
      code?: number;
      msg?: string;
    } & T;
    if (json.code !== 0) {
      throw new FeishuApiError(json.code ?? res.status, json.msg ?? res.statusText);
    }
    return json;
  }

  /** tenant_access_token 有效期 2 小时，按 appId 缓存。 */
  async tenantToken(appId: string, appSecret: string): Promise<string> {
    const cached = this.tokens.get(appId);
    if (cached && cached.expiresAt > this.now()) return cached.token;

    const { tenant_access_token, expire } = await this.call<{
      tenant_access_token: string;
      expire: number;
    }>('/open-apis/auth/v3/tenant_access_token/internal', {
      app_id: appId,
      app_secret: appSecret,
    });
    this.tokens.set(appId, {
      token: tenant_access_token,
      expiresAt: this.now() + (expire - EXPIRY_MARGIN_SECONDS) * 1000,
    });
    return tenant_access_token;
  }

  async createRecord(
    credentials: { appId: string; appSecret: string },
    table: { appToken: string; tableId: string },
    fields: Record<string, unknown>,
  ): Promise<string> {
    const token = await this.tenantToken(credentials.appId, credentials.appSecret);
    try {
      const { data } = await this.call<{ data: { record: { record_id: string } } }>(
        `/open-apis/bitable/v1/apps/${encodeURIComponent(table.appToken)}/tables/${encodeURIComponent(table.tableId)}/records`,
        { fields },
        token,
      );
      return data.record.record_id;
    } catch (err) {
      if (err instanceof FeishuApiError && TOKEN_ERRORS.has(err.code)) {
        this.tokens.delete(credentials.appId);
      }
      throw err;
    }
  }
}
