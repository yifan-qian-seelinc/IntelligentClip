import { type ArgumentsHost, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { AllExceptionsFilter } from './all-exceptions.filter.js';
import { ApiException } from './api-exception.js';
import { createValidationPipe } from './validation.pipe.js';

function fakeResponse(headersSent = false) {
  const res = {
    headersSent,
    statusCode: 0,
    body: undefined as unknown,
    status: vi.fn((code: number) => ((res.statusCode = code), res)),
    json: vi.fn((body: unknown) => ((res.body = body), res)),
    end: vi.fn(),
  };
  return res;
}

function run(exception: unknown, res = fakeResponse()) {
  const host = {
    switchToHttp: () => ({ getResponse: () => res }),
  } as unknown as ArgumentsHost;
  new AllExceptionsFilter().catch(exception, host);
  return res;
}

describe('AllExceptionsFilter', () => {
  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  it('HttpException 按状态码映射 code', () => {
    const res = run(new NotFoundException('Clip not found'));
    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({ error: { code: 'NOT_FOUND', message: 'Clip not found' } });
  });

  it('ApiException 用它自带的 code', () => {
    const res = run(new ApiException(400, 'FEISHU_NOT_CONFIGURED', 'Configure Feishu first'));
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({
      error: { code: 'FEISHU_NOT_CONFIGURED', message: 'Configure Feishu first' },
    });
  });

  it('校验失败时带上 details 数组', async () => {
    class Dto {}
    const err = await createValidationPipe()
      .transform({ extra: 1 }, { type: 'body', metatype: Dto })
      .catch((e: unknown) => e);
    const res = run(err);
    expect(res.statusCode).toBe(400);
    expect(res.body).toMatchObject({
      error: { code: 'VALIDATION_ERROR', details: [{ field: 'extra' }] },
    });
  });

  it('唯一约束冲突转成 409', () => {
    const err = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
      code: 'P2002',
      clientVersion: 'test',
    });
    const res = run(err);
    expect(res.statusCode).toBe(409);
    expect(res.body).toMatchObject({ error: { code: 'CONFLICT' } });
  });

  it('未知异常返回 500，不泄露原始信息', () => {
    const res = run(new Error('password=hunter2'));
    expect(res.statusCode).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain('hunter2');
  });

  it('响应头已经发出（比如 SSE 写到一半）时直接结束响应', () => {
    const res = run(new Error('boom'), fakeResponse(true));
    expect(res.end).toHaveBeenCalled();
    expect(res.json).not.toHaveBeenCalled();
  });
});
