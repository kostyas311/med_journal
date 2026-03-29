import { IsUUID, IsOptional, IsString, IsDateString, IsObject } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { PaginationDto } from '../../../common/dto/pagination.dto'

export class CreateEntryDto {
  @ApiProperty()
  @IsUUID()
  localId: string

  @ApiProperty()
  @IsUUID()
  templateId: string

  @ApiProperty()
  @IsUUID()
  locationId: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  equipmentId?: string

  @ApiProperty()
  @IsObject()
  data: Record<string, any>

  @ApiProperty()
  @IsDateString()
  createdAt: string
}

export class UpdateEntryDto {
  @ApiProperty()
  @IsObject()
  data: Record<string, any>

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string
}

export class EntryFiltersDto extends PaginationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  templateId?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  locationId?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  performedById?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  from?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  to?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string
}
