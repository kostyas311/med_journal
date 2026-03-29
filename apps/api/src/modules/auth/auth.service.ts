import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import * as bcrypt from 'bcrypt'
import { randomUUID } from 'crypto'
import { PrismaService } from '../../prisma/prisma.service'
import { LoginDto, RefreshDto } from './dto/auth.dto'

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    })
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Неверный email или пароль')
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash)
    if (!passwordValid) {
      throw new UnauthorizedException('Неверный email или пароль')
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    })

    const { accessToken, refreshToken } = await this.generateTokens(user.id, user.email, user.role)

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        isActive: user.isActive,
      },
    }
  }

  async refresh(dto: RefreshDto) {
    const tokenRecord = await this.prisma.refreshToken.findFirst({
      where: { isRevoked: false },
      include: { user: true },
    })

    // Find matching token by checking hash
    const allTokens = await this.prisma.refreshToken.findMany({
      where: { isRevoked: false, expiresAt: { gt: new Date() } },
      include: { user: true },
    })

    let matchedToken: typeof allTokens[0] | null = null
    for (const record of allTokens) {
      const match = await bcrypt.compare(dto.refreshToken, record.tokenHash)
      if (match) {
        matchedToken = record
        break
      }
    }

    if (!matchedToken || !matchedToken.user.isActive) {
      throw new UnauthorizedException('Недействительный refresh token')
    }

    // Revoke old token
    await this.prisma.refreshToken.update({
      where: { id: matchedToken.id },
      data: { isRevoked: true },
    })

    const { accessToken, refreshToken } = await this.generateTokens(
      matchedToken.user.id,
      matchedToken.user.email,
      matchedToken.user.role,
    )

    return { accessToken, refreshToken }
  }

  async logout(refreshToken: string) {
    const allTokens = await this.prisma.refreshToken.findMany({
      where: { isRevoked: false },
    })

    for (const record of allTokens) {
      const match = await bcrypt.compare(refreshToken, record.tokenHash)
      if (match) {
        await this.prisma.refreshToken.update({
          where: { id: record.id },
          data: { isRevoked: true },
        })
        return
      }
    }
  }

  private async generateTokens(userId: string, email: string, role: string) {
    const accessToken = this.jwt.sign(
      { sub: userId, email, role },
      { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m' },
    )

    const rawRefreshToken = randomUUID() + randomUUID()
    const tokenHash = await bcrypt.hash(rawRefreshToken, 10)

    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 30)

    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
      },
    })

    // Clean up old expired tokens
    await this.prisma.refreshToken.deleteMany({
      where: { userId, expiresAt: { lt: new Date() } },
    })

    return { accessToken, refreshToken: rawRefreshToken }
  }
}
