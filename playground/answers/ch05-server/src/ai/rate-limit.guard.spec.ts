import type { ExecutionContext } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Redis } from 'ioredis';
import { ApiException } from '../core/api-exception.js';
import { AiRateLimitGuard } from './rate-limit.guard.js';

describe('AiRateLimitGuard', () => {
  let count = 0;
  const calls: unknown[][] = [];
  const redis = {
    multi: () => {
      const chain = {
        incr: (...args: unknown[]) => (calls.push(['incr', ...args]), chain),
        expire: (...args: unknown[]) => (calls.push(['expire', ...args]), chain),
        exec: async () => [
          [null, ++count],
          [null, 1],
        ],
      };
      return chain;
    },
  } as unknown as Redis;
  const config = { get: () => '2' } as unknown as ConfigService;
  const setHeader = vi.fn();
  const context = {
    switchToHttp: () => ({
      getRequest: () => ({ user: { id: 'u1', role: 'USER' } }),
      getResponse: () => ({ setHeader }),
    }),
  } as unknown as ExecutionContext;

  beforeEach(() => {
    count = 0;
    calls.length = 0;
    setHeader.mockClear();
  });

  it('额度内放行，按用户和分钟计数，并且只在第一次设置过期时间', async () => {
    const guard = new AiRateLimitGuard(redis, config);
    await expect(guard.canActivate(context)).resolves.toBe(true);
    const [incr, expire] = calls;
    expect(incr[1]).toMatch(/^ratelimit:ai:u1:\d+$/);
    expect(expire).toEqual(['expire', incr[1], 60, 'NX']);
  });

  it('超出额度时抛 429 RATE_LIMITED，并带上 Retry-After', async () => {
    const guard = new AiRateLimitGuard(redis, config);
    await guard.canActivate(context);
    await guard.canActivate(context);
    const err = await guard.canActivate(context).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiException);
    expect((err as ApiException).getStatus()).toBe(429);
    expect((err as ApiException).code).toBe('RATE_LIMITED');
    const retryAfter = Number(setHeader.mock.calls[0][1]);
    expect(retryAfter).toBeGreaterThan(0);
    expect(retryAfter).toBeLessThanOrEqual(60);
  });
});
