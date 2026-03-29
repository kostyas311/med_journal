import { Module } from '@nestjs/common'
import { ThrottlerModule } from '@nestjs/throttler'
import { PrismaModule } from './prisma/prisma.module'
import { AuthModule } from './modules/auth/auth.module'
import { UsersModule } from './modules/users/users.module'
import { LocationsModule } from './modules/locations/locations.module'
import { EquipmentModule } from './modules/equipment/equipment.module'
import { TemplatesModule } from './modules/templates/templates.module'
import { EntriesModule } from './modules/entries/entries.module'
import { SyncModule } from './modules/sync/sync.module'
import { ExportsModule } from './modules/exports/exports.module'
import { HealthModule } from './modules/health/health.module'

@Module({
  imports: [
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    PrismaModule,
    AuthModule,
    UsersModule,
    LocationsModule,
    EquipmentModule,
    TemplatesModule,
    EntriesModule,
    SyncModule,
    ExportsModule,
    HealthModule,
  ],
})
export class AppModule {}
