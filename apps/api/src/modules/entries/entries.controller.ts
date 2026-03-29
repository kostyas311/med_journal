import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseGuards,
} from '@nestjs/common'
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger'
import { Role } from '@prisma/client'
import { EntriesService } from './entries.service'
import { CreateEntryDto, UpdateEntryDto, EntryFiltersDto } from './dto/entries.dto'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { RolesGuard } from '../../common/guards/roles.guard'
import { Roles } from '../../common/decorators/roles.decorator'
import { CurrentUser } from '../../common/decorators/current-user.decorator'

@ApiTags('entries')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('entries')
export class EntriesController {
  constructor(private service: EntriesService) {}

  @Get()
  @ApiOperation({ summary: 'Список записей (Employee видит только свои)' })
  findAll(
    @CurrentUser() user: any,
    @Query() filters: EntryFiltersDto,
  ) {
    return this.service.findAll(user.id, user.role, filters)
  }

  @Post()
  @ApiOperation({ summary: 'Создать запись' })
  create(@CurrentUser() user: any, @Body() dto: CreateEntryDto) {
    return this.service.create(user.id, dto)
  }

  @Get(':id')
  findOne(@CurrentUser() user: any, @Param('id') id: string) {
    return this.service.findOne(id, user.id, user.role)
  }

  @Patch(':id')
  update(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: UpdateEntryDto,
  ) {
    return this.service.update(id, user.id, user.role, dto)
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  cancel(@CurrentUser() user: any, @Param('id') id: string) {
    return this.service.cancel(id, user.id)
  }

  @Get(':id/revisions')
  getRevisions(@CurrentUser() user: any, @Param('id') id: string) {
    return this.service.getRevisions(id, user.id, user.role)
  }
}
