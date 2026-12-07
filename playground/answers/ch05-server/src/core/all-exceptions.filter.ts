import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from '../generated/prisma/client.js';
import { ApiException } from './api-exception.js';

const CODES: Record<number, string> = {
  400: 'VALIDATION_ERROR',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  429: 'RATE_LIMITED',
};

interface ErrorBody {
  status: number;
  code: string;
  message: string;
  details?: unknown;
}

function toErrorBody(exception: unknown): ErrorBody | null {
  if (exception instanceof ApiException) {
    return {
      status: exception.getStatus(),
      code: exception.code,
      message: exception.message,
    };
  }
  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    const body = exception.getResponse();
    const { message, details } =
      typeof body === 'string'
        ? { message: body, details: undefined }
        : (body as { message?: unknown; details?: unknown });
    return {
      status,
      code: CODES[status] ?? (status >= 500 ? 'INTERNAL_ERROR' : 'ERROR'),
      message: Array.isArray(message)
        ? message.join('; ')
        : typeof message === 'string'
          ? message
          : exception.message,
      details,
    };
  }
  // 唯一约束冲突：不用每个 service 自己 try/catch，统一在这里转成 409
  if (
    exception instanceof Prisma.PrismaClientKnownRequestError &&
    exception.code === 'P2002'
  ) {
    return { status: 409, code: 'CONFLICT', message: 'Resource already exists' };
  }
  return null;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    let body = toErrorBody(exception);
    if (!body) {
      this.logger.error(exception);
      body = { status: 500, code: 'INTERNAL_ERROR', message: 'Internal server error' };
    }

    // SSE 这类已经开始写响应的接口，出错时只能直接断开
    if (res.headersSent) {
      res.end();
      return;
    }
    const { status, details, ...error } = body;
    res
      .status(status)
      .json({ error: details === undefined ? error : { ...error, details } });
  }
}
