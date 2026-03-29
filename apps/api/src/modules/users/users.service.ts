import { Injectable, ConflictException, NotFoundException } from '@nestjs/common'
import * as bcrypt from 'bcrypt'
import { PrismaService } from '../../prisma/prisma.service'
import { CreateUserDto, UpdateUserDto } from './dto/users.dto'
import { paginate } from '../../common/dto/pagination.dto'

const USER_SELECT = {
  id: true,
  email: true,
  name: true,
  role: true,
  isActive: true,
  createdAt: true,
  lastLogin: true,
}

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll(page = 1, limit = 20) {
    const skip = (page - 1) * limit
    const [data, total] = await Promise.all([
      this.prisma.user.findMany({ skip, take: limit, select: USER_SELECT, orderBy: { name: 'asc' } }),
      this.prisma.user.count(),
    ])
    return paginate(data, total, page, limit)
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: USER_SELECT })
    if (!user) throw new NotFoundException('Пользователь не найден')
    return user
  }

  async create(dto: CreateUserDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } })
    if (exists) throw new ConflictException('Пользователь с таким email уже существует')

    const passwordHash = await bcrypt.hash(dto.password, 12)
    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        name: dto.name,
        passwordHash,
        role: dto.role ?? 'EMPLOYEE',
      },
      select: USER_SELECT,
    })
    return user
  }

  async update(id: string, dto: UpdateUserDto) {
    await this.findOne(id)

    const data: any = {}
    if (dto.name) data.name = dto.name
    if (dto.role) data.role = dto.role
    if (typeof dto.isActive === 'boolean') data.isActive = dto.isActive
    if (dto.password) data.passwordHash = await bcrypt.hash(dto.password, 12)

    return this.prisma.user.update({ where: { id }, data, select: USER_SELECT })
  }
}
