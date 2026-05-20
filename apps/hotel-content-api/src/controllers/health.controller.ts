import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PlatformHealthService } from '../services/platform-health.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly platformHealth: PlatformHealthService) {}

  @Get()
  @ApiOperation({ summary: 'Liveness probe' })
  check() {
    return { status: 'ok', service: 'hotel-content-api', timestamp: new Date().toISOString() };
  }

  @Get('ready')
  @ApiOperation({ summary: 'Readiness probe with dependency checks' })
  async ready() {
    return this.platformHealth.check();
  }
}
