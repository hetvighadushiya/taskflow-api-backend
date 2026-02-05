import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class AddProjectMemberDto {
  @ApiProperty({
    example: '4af2c964-042a-468f-8189-f85177e747ed',
    description: 'User UUID to add as member (Aashwi)',
  })
  @IsUUID()
  userId: string;
}
