import { IsArray, IsString, IsUUID, IsOptional } from 'class-validator';

export class ApproveMappingDto {
  @IsUUID()
  masterHotelId!: string;

  @IsString()
  reviewedBy!: string;
}

export class RejectMappingDto {
  @IsString()
  reviewedBy!: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class MergeHotelsDto {
  @IsUUID()
  targetMasterHotelId!: string;

  @IsArray()
  @IsUUID('4', { each: true })
  sourceMasterHotelIds!: string[];
}

export class SplitHotelDto {
  @IsUUID()
  sourceMasterHotelId!: string;

  @IsArray()
  @IsUUID('4', { each: true })
  supplierHotelIds!: string[];

  @IsString()
  newCanonicalName!: string;

  @IsString()
  newNormalizedName!: string;

  @IsString()
  reviewedBy!: string;
}
