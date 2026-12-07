import { InjectQueue, Processor, WorkerHost, BullModule } from '@nestjs/bullmq';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import type { Job, Queue } from 'bullmq';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import {
  type AuthUser,
  CurrentUser,
  JwtAuthGuard,
} from '../auth/auth.module.js';
import { ClipsModule } from '../clips/clips.module.js';
import { ClipsService } from '../clips/clips.service.js';
import { ApiException } from '../core/api-exception.js';
import { PrismaService } from '../core/core.module.js';
import type { Clip } from '../generated/prisma/client.js';
import { FeishuClient } from './feishu-client.js';
import { SecretBox } from './secret-box.js';

export const FEISHU_QUEUE = 'feishu-export';

interface ExportJobData {
  userId: string;
  clipId: string;
}

class FeishuConfigDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(200) appId: string;
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(500) appSecret: string;
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(200) appToken: string;
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(200) tableId: string;
}

@Injectable()
class FeishuCrypto extends SecretBox {
  constructor(config: ConfigService) {
    super(config.getOrThrow<string>('ENCRYPTION_KEY'));
  }
}

@Injectable()
class FeishuApi extends FeishuClient {
  constructor(config: ConfigService) {
    super(config.get<string>('FEISHU_BASE_URL') ?? 'https://open.feishu.cn');
  }
}

/** 字段名和插件 feishuBitable.ts 里默认建的表一致。 */
function toFeishuFields(clip: Clip) {
  return {
    标题: clip.title,
    链接: clip.url,
    摘要: clip.summary,
    来源: clip.source,
    标签: clip.tags.join(', '),
    关键要点: clip.keyPoints.join('\n'),
    创建时间: clip.createdAt.getTime(),
  };
}

@Processor(FEISHU_QUEUE)
class FeishuExportProcessor extends WorkerHost {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: FeishuCrypto,
    private readonly feishu: FeishuApi,
  ) {
    super();
  }

  async process(job: Job<ExportJobData>) {
    const { userId, clipId } = job.data;
    const [clip, integration] = await Promise.all([
      this.prisma.clip.findFirst({ where: { id: clipId, userId } }),
      this.prisma.feishuIntegration.findUnique({ where: { userId } }),
    ]);
    if (!clip) throw new Error('Clip no longer exists');
    if (!integration) throw new Error('Feishu integration removed');

    const recordId = await this.feishu.createRecord(
      {
        appId: integration.appId,
        appSecret: this.crypto.decrypt(integration.appSecretEncrypted),
      },
      integration,
      toFeishuFields(clip),
    );
    await this.prisma.clip.update({
      where: { id: clip.id },
      data: { syncedToFeishu: true, feishuRecordId: recordId },
    });
    return { recordId };
  }
}

@ApiTags('feishu')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
class FeishuController {
  private readonly backoffMs: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly clips: ClipsService,
    private readonly crypto: FeishuCrypto,
    @InjectQueue(FEISHU_QUEUE) private readonly queue: Queue<ExportJobData>,
    config: ConfigService,
  ) {
    this.backoffMs = Number(config.get('EXPORT_BACKOFF_MS') ?? 2000);
  }

  @Put('integrations/feishu')
  async save(@CurrentUser() user: AuthUser, @Body() dto: FeishuConfigDto) {
    const { appSecret, ...rest } = dto;
    const data = { ...rest, appSecretEncrypted: this.crypto.encrypt(appSecret) };
    const saved = await this.prisma.feishuIntegration.upsert({
      where: { userId: user.id },
      create: { ...data, userId: user.id },
      update: data,
    });
    return this.toResponse(saved);
  }

  @Get('integrations/feishu')
  async get(@CurrentUser() user: AuthUser) {
    const found = await this.prisma.feishuIntegration.findUnique({
      where: { userId: user.id },
    });
    if (!found) throw new NotFoundException('Feishu is not configured');
    return this.toResponse(found);
  }

  @Post('clips/:id/export/feishu')
  @HttpCode(202)
  async export(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.clips.findOwned(user.id, id);
    const integration = await this.prisma.feishuIntegration.findUnique({
      where: { userId: user.id },
    });
    if (!integration) {
      throw new ApiException(400, 'FEISHU_NOT_CONFIGURED', 'Configure Feishu first');
    }
    const job = await this.queue.add(
      'export',
      { userId: user.id, clipId: id },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: this.backoffMs },
        // 不清理的话 Redis 里的任务记录会越积越多
        removeOnComplete: { age: 24 * 3600 },
        removeOnFail: { age: 7 * 24 * 3600 },
      },
    );
    return { jobId: job.id };
  }

  @Get('exports/:jobId')
  async job(@CurrentUser() user: AuthUser, @Param('jobId') jobId: string) {
    const job = await this.queue.getJob(jobId);
    if (!job || job.data.userId !== user.id) {
      throw new NotFoundException('Export job not found');
    }
    const state = await job.getState();
    return {
      jobId: job.id,
      state,
      attemptsMade: job.attemptsMade,
      ...(state === 'completed' ? { result: job.returnvalue } : {}),
      ...(state === 'failed' ? { failedReason: job.failedReason } : {}),
    };
  }

  private toResponse(i: { appId: string; appToken: string; tableId: string }) {
    return { appId: i.appId, appToken: i.appToken, tableId: i.tableId, hasSecret: true };
  }
}

@Module({
  imports: [BullModule.registerQueue({ name: FEISHU_QUEUE }), ClipsModule],
  controllers: [FeishuController],
  providers: [FeishuCrypto, FeishuApi, FeishuExportProcessor],
})
export class FeishuModule {}
