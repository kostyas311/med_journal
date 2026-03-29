import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'

export class CreateLocationDto {
  name: string
  code?: string
  description?: string
}

@Injectable()
export class LocationsService {
  constructor(private prisma: PrismaService) {}

  async findAll(isActive?: boolean) {
    return this.prisma.location.findMany({
      where: isActive !== undefined ? { isActive } : undefined,
      orderBy: { name: 'asc' },
    })
  }

  async findOne(id: string) {
    const loc = await this.prisma.location.findUnique({ where: { id } })
    if (!loc) throw new NotFoundException('Помещение не найдено')
    return loc
  }

  async create(dto: CreateLocationDto) {
    if (dto.code) {
      const exists = await this.prisma.location.findUnique({ where: { code: dto.code } })
      if (exists) throw new ConflictException('Помещение с таким кодом уже существует')
    }
    return this.prisma.location.create({ data: dto })
  }

  async update(id: string, dto: Partial<CreateLocationDto> & { isActive?: boolean }) {
    await this.findOne(id)
    return this.prisma.location.update({ where: { id }, data: dto })
  }

  async remove(id: string) {
    await this.findOne(id)
    return this.prisma.location.update({ where: { id }, data: { isActive: false } })
  }
}
