import { Controller, Get } from '@nestjs/common';
import { HealthService, HealthStatus, DbHealthStatus, SearchHealthStatus } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  getHealth(): HealthStatus {
    return this.health.getHealth();
  }

  @Get('db')
  async getDbHealth(): Promise<DbHealthStatus> {
    return this.health.getDbHealth();
  }

  @Get('search')
  async getSearchHealth(): Promise<SearchHealthStatus> {
    return this.health.getSearchHealth();
  }
}
