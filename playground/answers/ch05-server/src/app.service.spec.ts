import type { Redis } from 'ioredis';
import { AppService } from './app.service.js';
import type { PrismaService } from './core/core.module.js';

describe('AppService.health', () => {
  const prisma = { $queryRaw: vi.fn() };
  const redis = { ping: vi.fn() };
  const service = new AppService(
    prisma as unknown as PrismaService,
    redis as unknown as Redis,
  );

  it('两项都正常时 status 是 ok', async () => {
    prisma.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);
    redis.ping.mockResolvedValue('PONG');
    expect(await service.health()).toEqual({
      status: 'ok',
      checks: { database: 'up', redis: 'up' },
    });
  });

  it('任何一项失败时 status 是 error，并标出哪一项 down', async () => {
    prisma.$queryRaw.mockResolvedValue([]);
    redis.ping.mockRejectedValue(new Error('ECONNREFUSED'));
    expect(await service.health()).toEqual({
      status: 'error',
      checks: { database: 'up', redis: 'down' },
    });
  });
});
