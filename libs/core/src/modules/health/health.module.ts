import { DynamicModule, Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';

import { CoreConfig } from '@lib/core/config/core.schema';

import { HealthController } from './health.controller';
import { HealthService } from './health.service';

@Module({})
export class HealthModule {
  static forRoot(config: CoreConfig): DynamicModule {
    if (!config.core.server.healthCheck.enabled) {
      return {
        module: HealthModule,
      };
    }

    return {
      module: HealthModule,
      imports: [DiscoveryModule],
      controllers: [HealthController],
      providers: [HealthService],
      exports: [HealthService],
    };
  }
}
