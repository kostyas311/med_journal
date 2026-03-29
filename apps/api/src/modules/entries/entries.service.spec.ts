import { Test, TestingModule } from '@nestjs/testing'
import { NotFoundException, ForbiddenException } from '@nestjs/common'
import { EntriesService } from './entries.service'
import { PrismaService } from '../../prisma/prisma.service'

const mockEntry = {
  id: 'entry-1',
  localId: 'local-1',
  templateId: 'tpl-1',
  locationId: 'loc-1',
  equipmentId: null,
  performedById: 'user-1',
  data: { temp: 22 },
  status: 'SYNCED',
  isCancelled: false,
  serverVersion: 1,
  createdAt: new Date(),
  updatedAt: new Date(),
  syncedAt: new Date(),
  cancelledById: null,
  cancelledAt: null,
  template: { id: 'tpl-1', name: 'Уборка', type: 'CLEANING_CURRENT' },
  location: { id: 'loc-1', name: 'Кабинет 101' },
  equipment: null,
  performedBy: { id: 'user-1', name: 'Иван Иванов' },
  revisions: [],
}

describe('EntriesService', () => {
  let service: EntriesService

  const mockPrisma = {
    journalEntry: {
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    entryRevision: {
      count: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EntriesService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile()

    service = module.get<EntriesService>(EntriesService)
    jest.clearAllMocks()
  })

  describe('findAll', () => {
    it('filters by performedById for EMPLOYEE role', async () => {
      mockPrisma.journalEntry.findMany.mockResolvedValue([mockEntry])
      mockPrisma.journalEntry.count.mockResolvedValue(1)

      await service.findAll('user-1', 'EMPLOYEE', { page: 1, limit: 30 } as any)

      expect(mockPrisma.journalEntry.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ performedById: 'user-1' }),
        }),
      )
    })

    it('does not filter by performedById for ADMIN role', async () => {
      mockPrisma.journalEntry.findMany.mockResolvedValue([])
      mockPrisma.journalEntry.count.mockResolvedValue(0)

      await service.findAll('admin-1', 'ADMIN', { page: 1, limit: 30 } as any)

      const callArgs = mockPrisma.journalEntry.findMany.mock.calls[0][0]
      expect(callArgs.where).not.toHaveProperty('performedById')
    })

    it('returns paginated result', async () => {
      mockPrisma.journalEntry.findMany.mockResolvedValue([mockEntry])
      mockPrisma.journalEntry.count.mockResolvedValue(1)

      const result = await service.findAll('user-1', 'EMPLOYEE', { page: 1, limit: 30 } as any)

      expect(result.data).toHaveLength(1)
      expect(result.total).toBe(1)
      expect(result.totalPages).toBe(1)
    })
  })

  describe('findOne', () => {
    it('returns entry for owner', async () => {
      mockPrisma.journalEntry.findUnique.mockResolvedValue(mockEntry)

      const result = await service.findOne('entry-1', 'user-1', 'EMPLOYEE')

      expect(result.id).toBe('entry-1')
    })

    it('throws NotFoundException for missing entry', async () => {
      mockPrisma.journalEntry.findUnique.mockResolvedValue(null)

      await expect(service.findOne('nonexistent', 'user-1', 'EMPLOYEE'))
        .rejects.toThrow(NotFoundException)
    })

    it('throws ForbiddenException when EMPLOYEE accesses another user entry', async () => {
      mockPrisma.journalEntry.findUnique.mockResolvedValue(mockEntry)

      await expect(service.findOne('entry-1', 'other-user', 'EMPLOYEE'))
        .rejects.toThrow(ForbiddenException)
    })

    it('allows ADMIN to access any entry', async () => {
      mockPrisma.journalEntry.findUnique.mockResolvedValue(mockEntry)

      const result = await service.findOne('entry-1', 'admin-id', 'ADMIN')

      expect(result.id).toBe('entry-1')
    })
  })

  describe('create', () => {
    it('returns existing entry when localId already exists (idempotent)', async () => {
      mockPrisma.journalEntry.findUnique.mockResolvedValue(mockEntry)

      const result = await service.create('user-1', {
        localId: 'local-1',
        templateId: 'tpl-1',
        locationId: 'loc-1',
        data: {},
        createdAt: new Date().toISOString(),
      } as any)

      expect(result).toBe(mockEntry)
      expect(mockPrisma.journalEntry.create).not.toHaveBeenCalled()
    })

    it('creates new entry when localId is unique', async () => {
      mockPrisma.journalEntry.findUnique.mockResolvedValue(null)
      mockPrisma.journalEntry.create.mockResolvedValue(mockEntry)

      await service.create('user-1', {
        localId: 'new-local-id',
        templateId: 'tpl-1',
        locationId: 'loc-1',
        data: { temp: 22 },
        createdAt: new Date().toISOString(),
      } as any)

      expect(mockPrisma.journalEntry.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'SYNCED', performedById: 'user-1' }),
        }),
      )
    })
  })

  describe('cancel', () => {
    it('marks entry as cancelled', async () => {
      mockPrisma.journalEntry.findUnique.mockResolvedValue(mockEntry)
      mockPrisma.journalEntry.update.mockResolvedValue({ ...mockEntry, isCancelled: true })

      await service.cancel('entry-1', 'admin-1')

      expect(mockPrisma.journalEntry.update).toHaveBeenCalledWith({
        where: { id: 'entry-1' },
        data: expect.objectContaining({ isCancelled: true, cancelledById: 'admin-1' }),
      })
    })

    it('throws NotFoundException for missing entry', async () => {
      mockPrisma.journalEntry.findUnique.mockResolvedValue(null)

      await expect(service.cancel('nonexistent', 'admin-1'))
        .rejects.toThrow(NotFoundException)
    })
  })
})
