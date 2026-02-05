import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class CreateProjectDto {
  @ApiProperty({
    example: 'Zoho Task Management',
    minLength: 2,
  })
  @IsString()
  @MinLength(2)
  name: string;
}
