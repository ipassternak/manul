import { Controller, Get, Res } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Response } from 'express';

import { HealthService } from './health.service';
import {
  HealthCheckResult,
  HealthCheckResultJsonSchema,
  ReadinessCheckResult,
  ReadinessCheckResultJsonSchema,
} from './schemas/health.schema';

@Controller()
export class HealthController {
  constructor(private healthService: HealthService) {}

  @Get('/healthz')
  @ApiOperation({ summary: 'Health check endpoint' })
  @ApiResponse({ status: 200, schema: HealthCheckResultJsonSchema })
  @ApiResponse({ status: 503, schema: HealthCheckResultJsonSchema })
  async check(
    @Res({ passthrough: true }) res: Response,
  ): Promise<HealthCheckResult> {
    const result = await this.healthService.healthCheck();

    res.status(result.success ? 200 : 503);

    return result;
  }

  @Get('/readyz')
  @ApiOperation({ summary: 'Readiness check endpoint' })
  @ApiResponse({ status: 200, schema: ReadinessCheckResultJsonSchema })
  @ApiResponse({ status: 503, schema: ReadinessCheckResultJsonSchema })
  async readiness(
    @Res({ passthrough: true }) res: Response,
  ): Promise<ReadinessCheckResult> {
    const result = await this.healthService.readinessCheck();

    res.status(result.success ? 200 : 503);

    return result;
  }
}
