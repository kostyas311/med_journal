import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { EquipmentType } from '@prisma/client'

export class CreateEquipmentDto {
  name: string
  locationId: string
  type: EquipmentType
  serialNo?: string
  metadata?: Record<string, any>
}

@Injectable()
export class EquipmentService {
  constructor(private prisma: PrismaService) {}

  async findAll(locationId?: string, type?: EquipmentType, isActive = true) {
    return this.prisma.equipment.findMany({
      where: {
        ...(locationId ? { locationId } : {}),
        ...(type ? { type } : {}),
        isActive,
      },
      include: { location: { select: { id: true, name: true } } },
      orderBy: { name: 'asc' },
    })
  }

  async findOne(id: string) {
    const eq = await this.prisma.equipment.findUnique({
      where: { id },
      include: { location: { select: { id: true, name: true } } },
    })
    if (!eq) throw new NotFoundException('Оборудование не найдено')
    return eq
  }

  async create(dto: CreateEquipmentDto) {
    return this.prisma.equipment.create({ data: dto })
  }

  async update(id: string, dto: Partial<CreateEquipmentDto> & { isActive?: boolean }) {
    await this.findOne(id)
    return this.prisma.equipment.update({ where: { id }, data: dto })
  }
}
