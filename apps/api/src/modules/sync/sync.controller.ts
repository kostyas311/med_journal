import { Controller, Post, Body, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger'
import { SyncService, SyncPushItem } from './sync.service'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { IsArray, ValidateNested } from 'class-validator'
import { Type } from 'class-transformer'

class SyncPushDto {
  @IsArray()
  entries: SyncPushItem[]
}

@ApiTags('sync')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('sync')
export class SyncController {
  constructor(private service: SyncService) {}

  @Post('push')
  @ApiOperation({ summary: 'Отправить очередь записей на сервер' })
  push(@CurrentUser() user: any, @Body() dto: SyncPushDto) {
    return this.service.push(user.id, dto.entries)
  }
}
