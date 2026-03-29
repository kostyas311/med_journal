import { IsEmail, IsString, MinLength } from 'class-validator'
import { ApiProperty } from '@nestjs/swagger'

export class LoginDto {
  @ApiProperty({ example: 'admin@medjournal.local' })
  @IsEmail({}, { message: 'Введите корректный email' })
  email: string

  @ApiProperty({ example: 'Admin123!' })
  @IsString()
  @MinLength(6, { message: 'Пароль должен быть не менее 6 символов' })
  password: string
}

export class RefreshDto {
  @ApiProperty()
  @IsString()
  refreshToken: string
}

export class LogoutDto {
  @ApiProperty()
  @IsString()
  refreshToken: string
}
