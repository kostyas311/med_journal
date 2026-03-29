import { Test, TestingModule } from '@nestjs/testing'
import { SyncService } from './sync.service'
import { PrismaService } from '../../prisma/prisma.service'

const baseItem = {
  localId: 'local-1',
  templateId: 'tpl-1',
  locationId: 'loc-1',
  data: { temp: 22 },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}

describe('SyncService', () => {
  let service: SyncService

  const mockPrisma = {
    journalEntry: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SyncService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile()

    service = module.get<SyncService>(SyncService)
    jest.clearAllMocks()
  })

  describe('push', () => {
    it('creates new entries and returns them as accepted', async () => {
      mockPrisma.journalEntry.findUnique.mockResolvedValue(null)
      mockPrisma.journalEntry.create.mockResolvedValue({ id: 'server-1', localId: 'local-1' })

      const result = await service.push('user-1', [baseItem])

      expect(result.accepted).toHaveLength(1)
      expect(result.accepted[0]).toEqual({ localId: 'local-1', serverId: 'server-1' })
      expect(result.conflicts).toHaveLength(0)
      expect(result.errors).toHaveLength(0)
    })

    it('accepts update when same user re-syncs existing entry', async () => {
      const existing = {
        id: 'server-1',
        localId: 'local-1',
        updatedAt: new Date(Date.now() - 10000),
        performedById: 'user-1',
        data: { temp: 20 },
      }
      mockPrisma.journalEntry.findUnique.mockResolvedValue(existing)
      mockPrisma.journalEntry.update.mockResolvedValue(existing)

      const result = await service.push('user-1', [{ ...baseItem, updatedAt: new Date().toISOString() }])

      expect(result.accepted).toHaveLength(1)
      expect(mockPrisma.journalEntry.update).toHaveBeenCalled()
    })

    it('marks conflict when server is newer and different user', async () => {
      const existing = {
        id: 'server-1',
        localId: 'local-1',
        updatedAt: new Date(Date.now() + 10000), // server is newer
        performedById: 'other-user',
        data: { temp: 25 },
      }
      mockPrisma.journalEntry.findUnique.mockResolvedValue(existing)

      const result = await service.push('user-1', [{
        ...baseItem,
        updatedAt: new Date(Date.now() - 5000).toISOString(), // client is older
      }])

      expect(result.conflicts).toHaveLength(1)
      expect(result.conflicts[0].localId).toBe('local-1')
      expect(result.accepted).toHaveLength(0)
    })

    it('handles errors per item without aborting entire batch', async () => {
      mockPrisma.journalEntry.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(null)
      mockPrisma.journalEntry.create
        .mockRejectedValueOnce(new Error('DB error'))
        .mockResolvedValueOnce({ id: 'server-2', localId: 'local-2' })

      const result = await service.push('user-1', [
        baseItem,
        { ...baseItem, localId: 'local-2' },
      ])

      expect(result.errors).toHaveLength(1)
      expect(result.errors[0].localId).toBe('local-1')
      expect(result.accepted).toHaveLength(1)
      expect(result.accepted[0].localId).toBe('local-2')
    })

    it('handles empty input', async () => {
      const result = await service.push('user-1', [])

      expect(result.accepted).toHaveLength(0)
      expect(result.conflicts).toHaveLength(0)
      expect(result.errors).toHaveLength(0)
    })
  })
})
