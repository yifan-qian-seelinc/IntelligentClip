import {
  type CanActivate,
  type ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { Redis } from 'ioredis';
import type { AuthUser } from '../auth/auth.module.js';
import { ApiException } from '../core/api-exception.js';
import { REDIS } from '../core/core.module.js';

const WINDOW_SECONDS = 60;

/**
 * 固定窗口限流：每个用户每分钟一个计数器，存在 Redis 里，所有实例共享。
 * 必须放在 JwtAuthGuard 之后，因为要按用户计数。
 */
@Injectable()
export class AiRateLimitGuard implements CanActivate {
  private readonly limit: number;

  constructor(
    @Inject(REDIS) private readonly redis: Redis,
    config: ConfigService,
  ) {
    this.limit = Number(config.get('AI_RATE_LIMIT') ?? 20);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp();
    const user = http.getRequest<Request>().user as AuthUser;
    const nowSeconds = Math.floor(Date.now() / 1000);
    const window = Math.floor(nowSeconds / WINDOW_SECONDS);
    const key = `ratelimit:ai:${user.id}:${window}`;

    // INCR 和 EXPIRE 放进一个 MULTI 里一起执行；NX 表示只在第一次设置过期时间
    const results = await this.redis
      .multi()
      .incr(key)
      .expire(key, WINDOW_SECONDS, 'NX')
      .exec();
    const count = Number(results?.[0]?.[1] ?? 0);
    if (count <= this.limit) return true;

    const retryAfter = (window + 1) * WINDOW_SECONDS - nowSeconds;
    http.getResponse<Response>().setHeader('Retry-After', String(retryAfter));
    throw new ApiException(429, 'RATE_LIMITED', 'Too many AI requests');
  }
}
