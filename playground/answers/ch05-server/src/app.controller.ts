import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  /** 任何一项检查失败都返回 503，负载均衡和容器编排会据此把这个实例摘掉。 */
  @Get('health')
  async health(@Res({ passthrough: true }) res: Response) {
    const result = await this.appService.health();
    if (result.status !== 'ok') res.status(503);
    return result;
  }
}
