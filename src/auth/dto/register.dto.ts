import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { Role } from '@prisma/client';

export class RegisterDto {
  @ApiProperty({ example: 'Hetvi' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'hetvi@test.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ minLength: 8, example: 'Password@123' })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiPropertyOptional({
    enum: Role,
    example: Role.ADMIN,
    description: 'ADMIN / MANAGER / MEMBER',
  })
  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}
