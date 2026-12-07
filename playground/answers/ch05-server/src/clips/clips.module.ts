import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Module,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  type AuthUser,
  CurrentUser,
  JwtAuthGuard,
} from '../auth/auth.module.js';
import {
  CreateClipDto,
  ListClipsQuery,
  SyncClipsDto,
  UpdateClipDto,
} from './clips.dto.js';
import { ClipsService } from './clips.service.js';

@ApiTags('clips')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('clips')
class ClipsController {
  constructor(private readonly clips: ClipsService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateClipDto) {
    return this.clips.create(user.id, dto);
  }

  @Post('sync')
  @HttpCode(200)
  sync(@CurrentUser() user: AuthUser, @Body() dto: SyncClipsDto) {
    return this.clips.sync(user.id, dto);
  }

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: ListClipsQuery) {
    return this.clips.list(user.id, query);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.clips.get(user.id, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateClipDto,
  ) {
    return this.clips.update(user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.clips.remove(user.id, id);
  }
}

@Module({
  controllers: [ClipsController],
  providers: [ClipsService],
  exports: [ClipsService],
})
export class ClipsModule {}
