import { IsEmail, IsString, MinLength, IsOptional, IsEnum, IsBoolean } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Role } from '@prisma/client'

export class CreateUserDto {
  @ApiProperty({ example: 'user@medjournal.local' })
  @IsEmail({}, { message: 'Введите корректный email' })
  email: string

  @ApiProperty({ example: 'Иванова Мария Петровна' })
  @IsString()
  name: string

  @ApiProperty({ example: 'Password123!' })
  @IsString()
  @MinLength(6)
  password: string

  @ApiPropertyOptional({ enum: Role, default: Role.EMPLOYEE })
  @IsOptional()
  @IsEnum(Role)
  role?: Role = Role.EMPLOYEE
}

export class UpdateUserDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string

  @ApiPropertyOptional({ enum: Role })
  @IsOptional()
  @IsEnum(Role)
  role?: Role

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(6)
  password?: string
}
