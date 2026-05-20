import { IsArray, IsEnum, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ContentProvider } from '@prisma/client';

export class RunPipelineDto {
  @ApiPropertyOptional({ enum: ContentProvider, default: ContentProvider.SLETAT })
  @IsOptional()
  @IsEnum(ContentProvider)
  provider?: ContentProvider;

  @ApiPropertyOptional({ example: ['TR', 'AE', 'MV'] })
  @IsOptional()
  @IsArray()
  countryCodes?: string[];
}
