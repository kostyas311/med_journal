import { Test, TestingModule } from '@nestjs/testing'
import { UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import * as bcrypt from 'bcrypt'
import { AuthService } from './auth.service'
import { PrismaService } from '../../prisma/prisma.service'

const mockUser = {
  id: 'user-1',
  email: 'test@example.com',
  name: 'Test User',
  role: 'EMPLOYEE',
  passwordHash: bcrypt.hashSync('password123', 1),
  isActive: true,
  lastLogin: null,
  createdAt: new Date(),
  updatedAt: new Date(),
}

describe('AuthService', () => {
  let service: AuthService
  let prisma: PrismaService
  let jwt: JwtService

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    refreshToken: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
  }

  const mockJwt = {
    sign: jest.fn().mockReturnValue('mock-access-token'),
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwt },
      ],
    }).compile()

    service = module.get<AuthService>(AuthService)
    prisma = module.get<PrismaService>(PrismaService)
    jwt = module.get<JwtService>(JwtService)

    jest.clearAllMocks()
    mockPrisma.refreshToken.create.mockResolvedValue({ id: 'rt-1' })
    mockPrisma.refreshToken.deleteMany.mockResolvedValue({ count: 0 })
    mockPrisma.user.update.mockResolvedValue(mockUser)
  })

  describe('login', () => {
    it('returns tokens and user on valid credentials', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser)

      const result = await service.login({ email: 'test@example.com', password: 'password123' })

      expect(result.accessToken).toBe('mock-access-token')
      expect(result.refreshToken).toBeDefined()
      expect(result.user.email).toBe('test@example.com')
      expect(result.user.role).toBe('EMPLOYEE')
    })

    it('throws UnauthorizedException for unknown user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null)

      await expect(service.login({ email: 'unknown@example.com', password: 'pass' }))
        .rejects.toThrow(UnauthorizedException)
    })

    it('throws UnauthorizedException for wrong password', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser)

      await expect(service.login({ email: 'test@example.com', password: 'wrongpassword' }))
        .rejects.toThrow(UnauthorizedException)
    })

    it('throws UnauthorizedException for inactive user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ ...mockUser, isActive: false })

      await expect(service.login({ email: 'test@example.com', password: 'password123' }))
        .rejects.toThrow(UnauthorizedException)
    })

    it('normalizes email to lowercase', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser)

      await service.login({ email: 'TEST@EXAMPLE.COM', password: 'password123' })

      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@example.com' },
      })
    })
  })

  describe('logout', () => {
    it('revokes matching refresh token', async () => {
      const rawToken = 'some-raw-token'
      const tokenHash = await bcrypt.hash(rawToken, 1)
      mockPrisma.refreshToken.findMany.mockResolvedValue([
        { id: 'rt-1', tokenHash, isRevoked: false },
      ])
      mockPrisma.refreshToken.update.mockResolvedValue({})

      await service.logout(rawToken)

      expect(mockPrisma.refreshToken.update).toHaveBeenCalledWith({
        where: { id: 'rt-1' },
        data: { isRevoked: true },
      })
    })

    it('does nothing for unknown token', async () => {
      mockPrisma.refreshToken.findMany.mockResolvedValue([])

      await service.logout('unknown-token')

      expect(mockPrisma.refreshToken.update).not.toHaveBeenCalled()
    })
  })
})
