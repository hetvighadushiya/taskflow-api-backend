// dto/create-comment.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';

export class CreateCommentDto {
  @ApiProperty({
    maxLength: 500,
    example: 'Please complete this task before tomorrow standup.',
    description: 'Comment text (max 500 characters)',
  })
  @IsString()
  @MaxLength(500)
  content: string;
}
