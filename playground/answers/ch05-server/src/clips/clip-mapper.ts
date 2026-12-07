import type { Clip, Prisma } from '../generated/prisma/client.js';
import type { CreateClipDto } from './clips.dto.js';

/** 接口返回的剪藏，和插件 clip-db.ts 里的 Clip 类型对齐：时间是毫秒时间戳，没有值的字段是 null。 */
export function toClipResponse(clip: Clip) {
  return {
    id: clip.id,
    source: clip.source,
    url: clip.url,
    title: clip.title,
    rawTextSnippet: clip.rawTextSnippet,
    rawTextFull: clip.rawTextFull,
    summary: clip.summary,
    keyPoints: clip.keyPoints,
    tags: clip.tags,
    rating: clip.rating,
    notes: clip.notes,
    createdAt: clip.createdAt.getTime(),
    updatedAt: clip.updatedAt.getTime(),
    syncedToFeishu: clip.syncedToFeishu,
    feishuRecordId: clip.feishuRecordId,
  };
}

export type ClipResponse = ReturnType<typeof toClipResponse>;

/** 请求体转成写库用的数据。createdAt 不传时交给数据库的默认值。 */
export function toClipData({
  createdAt,
  ...rest
}: CreateClipDto): Omit<Prisma.ClipUncheckedCreateInput, 'userId'> {
  return {
    ...rest,
    ...(createdAt === undefined ? {} : { createdAt: new Date(createdAt) }),
  };
}
