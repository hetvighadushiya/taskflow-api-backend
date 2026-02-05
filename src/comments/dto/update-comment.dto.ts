// dto/update-comment.dto.ts
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateCommentDto {
  @ApiPropertyOptional({
    maxLength: 500,
    example: 'Updated comment after review.',
    description: 'Updated comment text (max 500 characters)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  content?: string;
}
