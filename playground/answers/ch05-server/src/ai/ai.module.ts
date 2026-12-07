import {
  Body,
  Controller,
  HttpCode,
  Logger,
  Module,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBearerAuth,
  ApiProperty,
  ApiPropertyOptional,
  ApiTags,
} from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  Length,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import type { Response } from 'express';
import OpenAI from 'openai';
import { JwtAuthGuard } from '../auth/auth.module.js';
import { ApiException } from '../core/api-exception.js';
import { buildSystemPrompt } from './prompt.js';
import { AiRateLimitGuard } from './rate-limit.guard.js';

class MessageDto {
  // 不允许 system：否则用户可以覆盖服务器的提示词
  @ApiProperty({ enum: ['user', 'assistant'] })
  @IsIn(['user', 'assistant'])
  role: 'user' | 'assistant';

  @ApiProperty({ minLength: 1, maxLength: 20000 })
  @IsString()
  @Length(1, 20000)
  content: string;
}

class ClipContextDto {
  @ApiProperty()
  @IsString()
  @MaxLength(500)
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  url?: string;

  @ApiProperty()
  @IsString()
  @MaxLength(200_000)
  content: string;
}

class ChatDto {
  @ApiPropertyOptional({ description: '不传时使用 AI_MODELS 里的第一个' })
  @IsOptional()
  @IsString()
  model?: string;

  @ApiProperty({ type: [MessageDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => MessageDto)
  messages: MessageDto[];

  @ApiPropertyOptional({ type: ClipContextDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ClipContextDto)
  clip?: ClipContextDto;
}

@ApiTags('ai')
@ApiBearerAuth()
@Controller('ai')
class AiController {
  private readonly logger = new Logger(AiController.name);
  private readonly openai: OpenAI;
  private readonly models: string[];

  constructor(config: ConfigService) {
    this.openai = new OpenAI({
      baseURL: config.getOrThrow<string>('OPENAI_BASE_URL'),
      apiKey: config.getOrThrow<string>('OPENAI_API_KEY'),
      // 重试会让用户等很久，而且重试的请求也要花钱，失败就直接告诉客户端
      maxRetries: 0,
    });
    this.models = config
      .getOrThrow<string>('AI_MODELS')
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);
  }

  /** 用 @Res() 自己写响应：Nest 的 @Sse() 只支持 GET。 */
  @Post('chat')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard, AiRateLimitGuard)
  async chat(@Body() dto: ChatDto, @Res() res: Response) {
    const model = dto.model ?? this.models[0];
    if (!this.models.includes(model)) {
      throw new ApiException(400, 'VALIDATION_ERROR', `Model not allowed: ${model}`);
    }
    const messages: OpenAI.ChatCompletionMessageParam[] = [
      ...(dto.clip
        ? [{ role: 'system' as const, content: buildSystemPrompt(dto.clip) }]
        : []),
      ...dto.messages.map(({ role, content }) => ({ role, content })),
    ];

    // 客户端断开后取消上游请求，否则大模型会继续生成，照样计费
    const abort = new AbortController();
    res.on('close', () => abort.abort());

    // 必须在写出响应头之前拿到上游的结果：一旦开始写 SSE，状态码就已经是 200，改不了了
    let stream: AsyncIterable<OpenAI.ChatCompletionChunk>;
    try {
      stream = await this.openai.chat.completions.create(
        { model, messages, stream: true },
        { signal: abort.signal },
      );
    } catch (err) {
      // 上游的错误信息里可能带着 Key，只在日志里记状态码
      const status = err instanceof OpenAI.APIError ? err.status : undefined;
      this.logger.warn(`AI upstream failed, status=${status ?? 'network'}`);
      throw new ApiException(502, 'AI_UPSTREAM_ERROR', 'AI service is unavailable');
    }

    res.status(200).set({
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      // 让 Nginx 之类的反向代理不要缓冲，否则客户端还是要等到最后才收到
      'X-Accel-Buffering': 'no',
    });
    res.flushHeaders();
    const send = (data: object) => res.write(`data: ${JSON.stringify(data)}\n\n`);

    try {
      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content;
        if (delta) send({ delta });
      }
      send({ done: true });
    } catch {
      if (!abort.signal.aborted) send({ error: 'AI stream interrupted' });
    } finally {
      res.end();
    }
  }
}

@Module({
  controllers: [AiController],
  providers: [AiRateLimitGuard],
})
export class AiModule {}
