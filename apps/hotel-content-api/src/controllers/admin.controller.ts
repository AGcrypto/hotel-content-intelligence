import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminStatsService } from '../services/admin-stats.service';

@ApiTags('admin')
@Controller('api/v1/admin')
export class AdminController {
  constructor(private readonly adminStats: AdminStatsService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Platform statistics for admin dashboard' })
  getStats() {
    return this.adminStats.getPlatformStats();
  }
}
