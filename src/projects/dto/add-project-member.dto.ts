import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class AddProjectMemberDto {
  @ApiProperty({
    example: '2afb156a-f75a-48e3-9b59-1300166d924e',
    description: 'User UUID to add as member',
  })
  @IsUUID()
  userId: string;
}
