import type { Clip } from '../generated/prisma/client.js';
import { toClipData, toClipResponse } from './clip-mapper.js';

describe('toClipResponse', () => {
  const row: Clip = {
    id: 'c1',
    userId: 'u1',
    source: 'webpage',
    url: 'https://example.com',
    title: 't',
    rawTextSnippet: '',
    rawTextFull: null,
    summary: '',
    keyPoints: [],
    tags: ['node'],
    rating: null,
    notes: null,
    syncedToFeishu: false,
    feishuRecordId: null,
    createdAt: new Date(1_700_000_000_000),
    updatedAt: new Date(1_700_000_000_500),
  };

  it('时间转成毫秒时间戳', () => {
    const res = toClipResponse(row);
    expect(res.createdAt).toBe(1_700_000_000_000);
    expect(res.updatedAt).toBe(1_700_000_000_500);
  });

  it('不暴露 userId', () => {
    expect(toClipResponse(row)).not.toHaveProperty('userId');
  });
});

describe('toClipData', () => {
  it('毫秒时间戳转成 Date', () => {
    const data = toClipData({
      source: 'webpage',
      url: 'u',
      title: 't',
      createdAt: 1_700_000_000_000,
    });
    expect(data.createdAt).toEqual(new Date(1_700_000_000_000));
  });

  it('没传 createdAt 时不写这个字段，交给数据库默认值', () => {
    expect(
      toClipData({ source: 'webpage', url: 'u', title: 't' }),
    ).not.toHaveProperty('createdAt');
  });
});
