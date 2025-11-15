import {
  BeforeApplicationShutdown,
  Injectable,
  Logger,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { DiscoveryService } from '@nestjs/core';

import {
  HealthCheckResult,
  ReadinessCheckResult,
} from './schemas/health.schema';
import {
  OnApplicationHealthCheck,
  OnApplicationReadinessCheck,
} from './types/health';

interface HealthCheck {
  provider: string;
  check: () => Promise<true>;
}

interface ReadinessCheck {
  provider: string;
  check: () => Promise<boolean>;
}

@Injectable()
export class HealthService
  implements OnApplicationBootstrap, BeforeApplicationShutdown
{
  private readonly logger = new Logger(HealthService.name);
  private readonly healthChecks: HealthCheck[] = [];
  private readonly readinessChecks: ReadinessCheck[] = [];
  private isShuttingDown = false;

  constructor(private readonly discoveryService: DiscoveryService) {}

  private isHealthCheckProvider(
    instance: unknown,
  ): instance is OnApplicationHealthCheck {
    return (
      !!instance &&
      typeof instance === 'object' &&
      typeof Reflect.get(instance, 'onApplicationHealthCheck') === 'function'
    );
  }

  private isReadinessCheckProvider(
    instance: unknown,
  ): instance is OnApplicationReadinessCheck {
    return (
      !!instance &&
      typeof instance === 'object' &&
      typeof Reflect.get(instance, 'onApplicationReadinessCheck') === 'function'
    );
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const results = await Promise.allSettled(
      this.healthChecks.map(({ check }) => check()),
    );

    const success = results.every((result) => result.status === 'fulfilled');

    const errors = results
      .filter((result) => result.status === 'rejected')
      .map((result, i) => ({
        provider: this.healthChecks[i].provider,
        error: { ...(<Error>result.reason) },
      }));

    if (errors.length > 0)
      this.logger.error({
        msg: 'Health check failed',
        service: `${HealthService.name}.healthCheck`,
        context: { errors },
      });

    return {
      success,
      status: success ? 'healthy' : 'unhealthy',
    };
  }

  async readinessCheck(): Promise<ReadinessCheckResult> {
    if (this.isShuttingDown)
      return {
        success: false,
        status: 'shutting_down',
      };

    const results = await Promise.all(
      this.readinessChecks.map(({ check }) => check().catch(() => false)),
    );

    const success = results.every((isReady) => isReady);

    return {
      success,
      status: success ? 'ready' : 'not_ready',
    };
  }

  onApplicationBootstrap(): void {
    const providers = this.discoveryService.getProviders();

    for (const provider of providers) {
      const instance: unknown = provider.instance;

      if (this.isHealthCheckProvider(instance))
        this.healthChecks.push({
          provider: <string>provider.name,
          check: instance.onApplicationHealthCheck.bind(instance),
        });

      if (this.isReadinessCheckProvider(instance))
        this.readinessChecks.push({
          provider: <string>provider.name,
          check: instance.onApplicationReadinessCheck.bind(instance),
        });
    }
  }

  beforeApplicationShutdown(): void {
    this.isShuttingDown = true;
  }
}
