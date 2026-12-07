import { HttpException } from '@nestjs/common';

/** 自带错误码的异常：同一个状态码可以对应不同的 code，比如 400 既可能是 VALIDATION_ERROR，也可能是 FEISHU_NOT_CONFIGURED。 */
export class ApiException extends HttpException {
  constructor(
    status: number,
    readonly code: string,
    message: string,
  ) {
    super(message, status);
  }
}
