import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
} from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export const CLIP_SOURCES = [
  'youtube',
  'bilibili',
  'webpage',
  'chat',
  'other',
  'screenshot',
] as const;
export type ClipSourceValue = (typeof CLIP_SOURCES)[number];

export class CreateClipDto {
  @ApiProperty({ enum: CLIP_SOURCES })
  @IsIn(CLIP_SOURCES)
  source: ClipSourceValue;

  @ApiProperty({ maxLength: 2048 })
  @IsString()
  @Length(1, 2048)
  url: string;

  @ApiProperty({ maxLength: 500 })
  @IsString()
  @Length(1, 500)
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  rawTextSnippet?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500_000)
  rawTextFull?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20_000)
  summary?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  keyPoints?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  tags?: string[];

  @ApiPropertyOptional({ minimum: 1, maximum: 5 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20_000)
  notes?: string;

  @ApiPropertyOptional({ description: '毫秒时间戳，不传时用服务器当前时间' })
  @IsOptional()
  @IsInt()
  @Min(0)
  createdAt?: number;
}

/** url 是剪藏的身份标识，source 和 createdAt 也不该事后修改。 */
export class UpdateClipDto extends PartialType(
  OmitType(CreateClipDto, ['url', 'source', 'createdAt'] as const),
) {}

export class SyncClipsDto {
  @ApiProperty({ type: [CreateClipDto], minItems: 1, maxItems: 100 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => CreateClipDto)
  clips: CreateClipDto[];
}

export class ListClipsQuery {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 20;

  @ApiPropertyOptional({ description: '不区分大小写，匹配标题、摘要或正文片段' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  q?: string;

  @ApiPropertyOptional({ enum: CLIP_SOURCES })
  @IsOptional()
  @IsIn(CLIP_SOURCES)
  source?: ClipSourceValue;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  tag?: string;
}
