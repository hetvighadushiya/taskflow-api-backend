import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { IsEmail, IsEnum, IsString, MinLength } from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ example: 'member@test.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Member One' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'Password@123', minLength: 6 })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiProperty({ example: 'MEMBER', enum: Role })
  @IsEnum(Role)
  role: Role;
}
