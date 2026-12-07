import { Test, TestingModule } from '@nestjs/testing';
import type { Response } from 'express';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('AppController', () => {
  let appController: AppController;
  const appService = { health: vi.fn() };
  const res = { status: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [{ provide: AppService, useValue: appService }],
    }).compile();

    appController = app.get(AppController);
  });

  it('全部正常时返回 200', async () => {
    const ok = { status: 'ok', checks: { database: 'up', redis: 'up' } };
    appService.health.mockResolvedValue(ok);
    expect(await appController.health(res as unknown as Response)).toEqual(ok);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('有一项失败时返回 503', async () => {
    appService.health.mockResolvedValue({
      status: 'error',
      checks: { database: 'up', redis: 'down' },
    });
    await appController.health(res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(503);
  });
});
