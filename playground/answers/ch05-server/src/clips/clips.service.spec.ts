import { NotFoundException } from '@nestjs/common';
import type { PrismaService } from '../core/core.module.js';
import { ClipsService } from './clips.service.js';

// 不连数据库：只验证 service 传给 Prisma 的查询条件，以及它对返回值的处理
function setup() {
  const row = {
    id: 'c1',
    createdAt: new Date(1),
    updatedAt: new Date(2),
    keyPoints: [],
    tags: [],
  };
  const clip = {
    findMany: vi.fn(async () => [row]),
    count: vi.fn(async () => 1),
    findFirst: vi.fn(async (): Promise<typeof row | null> => null),
    update: vi.fn(async () => row),
    deleteMany: vi.fn(async () => ({ count: 0 })),
    upsert: vi.fn(async () => row),
  };
  const prisma = {
    clip,
    $transaction: vi.fn(async (arg: unknown) =>
      typeof arg === 'function' ? arg({ clip }) : Promise.all(arg as Promise<unknown>[]),
    ),
  };
  return { clip, service: new ClipsService(prisma as unknown as PrismaService) };
}

describe('ClipsService', () => {
  it('列表：所有条件都带上 userId，关键词同时匹配三个字段', async () => {
    const { clip, service } = setup();
    const res = await service.list('u1', {
      page: 2,
      pageSize: 10,
      q: 'node',
      source: 'youtube',
      tag: 'video',
    });
    const where = {
      userId: 'u1',
      source: 'youtube',
      tags: { has: 'video' },
      OR: [
        { title: { contains: 'node', mode: 'insensitive' } },
        { summary: { contains: 'node', mode: 'insensitive' } },
        { rawTextSnippet: { contains: 'node', mode: 'insensitive' } },
      ],
    };
    expect(clip.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where, skip: 10, take: 10 }),
    );
    expect(clip.count).toHaveBeenCalledWith({ where });
    expect(res).toMatchObject({ total: 1, page: 2, pageSize: 10 });
    expect(res.items[0].createdAt).toBe(1);
  });

  it('没有筛选条件时只按 userId 过滤', async () => {
    const { clip, service } = setup();
    await service.list('u1', { page: 1, pageSize: 20 });
    expect(clip.count).toHaveBeenCalledWith({ where: { userId: 'u1' } });
  });

  it('查询、修改、删除别人的剪藏都是 404', async () => {
    const { clip, service } = setup();
    await expect(service.get('u1', 'c1')).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.update('u1', 'c1', { title: 'x' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(service.remove('u1', 'c1')).rejects.toBeInstanceOf(NotFoundException);
    expect(clip.findFirst).toHaveBeenCalledWith({ where: { id: 'c1', userId: 'u1' } });
    expect(clip.update).not.toHaveBeenCalled();
  });

  it('批量同步：按已存在的 url 数量算出新增和更新，批内重复的 url 算更新', async () => {
    const { clip, service } = setup();
    clip.count.mockResolvedValue(1);
    const input = (url: string) => ({ source: 'webpage' as const, url, title: url });
    const res = await service.sync('u1', {
      clips: [input('a'), input('b'), input('c'), input('c')],
    });
    expect(res).toEqual({ created: 2, updated: 2 });
    expect(clip.upsert).toHaveBeenCalledTimes(4);
    expect(clip.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId_url: { userId: 'u1', url: 'a' } } }),
    );
  });
});
