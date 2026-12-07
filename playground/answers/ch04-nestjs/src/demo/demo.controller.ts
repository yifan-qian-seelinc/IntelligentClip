import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';

export class EchoDto {
  @ApiProperty({ minLength: 1, maxLength: 100 })
  @IsString()
  @Length(1, 100)
  message: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 5, default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  repeat: number = 1;
}

@Controller('demo')
export class DemoController {
  @Post('echo')
  @HttpCode(200)
  echo(@Body() dto: EchoDto) {
    return { result: dto.message.repeat(dto.repeat) };
  }

  @Get('items/:id')
  item(@Param('id', ParseIntPipe) id: number) {
    return { id, type: typeof id };
  }

  @Get('boom')
  boom(): never {
    throw new Error('database password is hunter2');
  }
}
