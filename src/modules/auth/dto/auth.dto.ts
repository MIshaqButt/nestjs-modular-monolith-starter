import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { Role } from '../../../common/decorators/roles.decorator';

export class RegisterDto {
  @ApiProperty({ example: 'ishaq@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Muhammad Ishaq Butt' })
  @IsString()
  @MinLength(2)
  name: string;

  @ApiProperty({ example: 'StrongPass123!', minLength: 8 })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiPropertyOptional({ enum: Role, default: Role.MEMBER })
  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}

export class LoginDto {
  @ApiProperty({ example: 'admin@modular.dev' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Admin123!' })
  @IsString()
  @MinLength(8)
  password: string;
}

export class RefreshTokenDto {
  @ApiProperty({ description: 'Opaque rotating refresh token returned by /auth/login or /auth/refresh' })
  @IsString()
  @MinLength(16)
  refreshToken: string;
}
