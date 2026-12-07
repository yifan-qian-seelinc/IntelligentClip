import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../core/core.module.js';
import type { Prisma } from '../generated/prisma/client.js';
import { toClipData, toClipResponse } from './clip-mapper.js';
import type {
  CreateClipDto,
  ListClipsQuery,
  SyncClipsDto,
  UpdateClipDto,
} from './clips.dto.js';

@Injectable()
export class ClipsService {
  constructor(private readonly prisma: PrismaService) {}

  /** 同一用户重复的 url 会触发唯一约束（P2002），由全局过滤器转成 409。 */
  async create(userId: string, dto: CreateClipDto) {
    const clip = await this.prisma.clip.create({
      data: { ...toClipData(dto), userId },
    });
    return toClipResponse(clip);
  }

  async list(userId: string, { page, pageSize, q, source, tag }: ListClipsQuery) {
    const where: Prisma.ClipWhereInput = {
      userId,
      ...(source ? { source } : {}),
      ...(tag ? { tags: { has: tag } } : {}),
      ...(q
        ? {
            OR: (['title', 'summary', 'rawTextSnippet'] as const).map((field) => ({
              [field]: { contains: q, mode: 'insensitive' as const },
            })),
          }
        : {}),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.clip.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.clip.count({ where }),
    ]);
    return { items: rows.map(toClipResponse), total, page, pageSize };
  }

  /** 查不到和不属于自己都是 404。 */
  async findOwned(userId: string, id: string) {
    const clip = await this.prisma.clip.findFirst({ where: { id, userId } });
    if (!clip) throw new NotFoundException('Clip not found');
    return clip;
  }

  async get(userId: string, id: string) {
    return toClipResponse(await this.findOwned(userId, id));
  }

  async update(userId: string, id: string, dto: UpdateClipDto) {
    await this.findOwned(userId, id);
    return toClipResponse(
      await this.prisma.clip.update({ where: { id }, data: dto }),
    );
  }

  async remove(userId: string, id: string) {
    const { count } = await this.prisma.clip.deleteMany({ where: { id, userId } });
    if (count === 0) throw new NotFoundException('Clip not found');
  }

  /** 按 url 新增或更新。整批在一个事务里，任何一条失败都全部回滚。 */
  async sync(userId: string, { clips }: SyncClipsDto) {
    const urls = [...new Set(clips.map((c) => c.url))];
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.clip.count({
        where: { userId, url: { in: urls } },
      });
      for (const clip of clips) {
        const { createdAt: _createdAt, url: _url, source: _source, ...changes } =
          toClipData(clip);
        await tx.clip.upsert({
          where: { userId_url: { userId, url: clip.url } },
          create: { ...toClipData(clip), userId },
          update: changes,
        });
      }
      const created = urls.length - existing;
      return { created, updated: clips.length - created };
    });
  }
}
