import { IsArray, IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ContentProvider } from '@prisma/client';

export class TriggerIngestionDto {
  @ApiPropertyOptional({ enum: ContentProvider, default: ContentProvider.SLETAT })
  @IsOptional()
  @IsEnum(ContentProvider)
  provider?: ContentProvider;

  @ApiPropertyOptional({ example: ['TR', 'AE', 'MV'] })
  @IsOptional()
  @IsArray()
  countryCodes?: string[];

  @ApiPropertyOptional({ default: 100 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(500)
  batchSize?: number;
}
