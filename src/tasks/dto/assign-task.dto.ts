import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class AssignTaskDto {
  @ApiProperty({
    example: '4af2c964-042a-468f-8189-f85177e747ed',
    description: 'User UUID to assign task to (Aashwi)',
  })
  @IsUUID()
  userId: string;
}
