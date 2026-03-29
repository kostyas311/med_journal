import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { Role, EquipmentType } from '@prisma/client'
import { EquipmentService, CreateEquipmentDto } from './equipment.service'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { RolesGuard } from '../../common/guards/roles.guard'
import { Roles } from '../../common/decorators/roles.decorator'

@ApiTags('equipment')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('equipment')
export class EquipmentController {
  constructor(private service: EquipmentService) {}

  @Get()
  findAll(
    @Query('locationId') locationId?: string,
    @Query('type') type?: EquipmentType,
    @Query('isActive') isActive?: string,
  ) {
    return this.service.findAll(locationId, type, isActive !== 'false')
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id)
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  create(@Body() dto: CreateEquipmentDto) {
    return this.service.create(dto)
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  update(@Param('id') id: string, @Body() dto: any) {
    return this.service.update(id, dto)
  }
}
