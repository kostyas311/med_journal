import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'

@Injectable()
export class TemplatesService {
  constructor(private prisma: PrismaService) {}

  async findAll(isActive = true) {
    return this.prisma.journalTemplate.findMany({
      where: { isActive },
      orderBy: { name: 'asc' },
    })
  }

  async findOne(id: string) {
    const t = await this.prisma.journalTemplate.findUnique({ where: { id } })
    if (!t) throw new NotFoundException('Шаблон не найден')
    return t
  }

  async create(data: any) {
    return this.prisma.journalTemplate.create({ data })
  }

  async update(id: string, data: any) {
    await this.findOne(id)
    return this.prisma.journalTemplate.update({ where: { id }, data })
  }
}
