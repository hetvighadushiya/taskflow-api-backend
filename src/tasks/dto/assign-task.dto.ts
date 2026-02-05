import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class AssignTaskDto {
  @ApiProperty({
    example: '2afb156a-f75a-48e3-9b59-1300166d924e',
  })
  @IsUUID()
  userId: string;
}
