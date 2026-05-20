import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { MasterHotelRepository } from './repositories/master-hotel.repository';
import { SupplierHotelRepository } from './repositories/supplier-hotel.repository';
import { MappingRepository } from './repositories/mapping.repository';
import { RawPayloadRepository } from './repositories/raw-payload.repository';

@Global()
@Module({
  providers: [
    PrismaService,
    MasterHotelRepository,
    SupplierHotelRepository,
    MappingRepository,
    RawPayloadRepository,
  ],
  exports: [
    PrismaService,
    MasterHotelRepository,
    SupplierHotelRepository,
    MappingRepository,
    RawPayloadRepository,
  ],
})
export class DatabaseModule {}
