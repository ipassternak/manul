import {
  Injectable,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';

import { OnApplicationHealthCheck } from '@lib/core/modules/health';
import { DbConfig } from '@lib/db/config/db.schema';

import { PrismaClient } from './prisma/generated/client';

@Injectable()
export class MainClient
  extends PrismaClient
  implements
    OnApplicationHealthCheck,
    OnApplicationBootstrap,
    OnApplicationShutdown
{
  constructor(configService: ConfigService<DbConfig, true>) {
    super({
      adapter: new PrismaPg({
        connectionString: configService.get('db.main.url', { infer: true }),
      }),
      errorFormat: 'minimal',
    });
  }

  async onApplicationBootstrap(): Promise<void> {
    await this.$connect();
    await this.$executeRawUnsafe('select 1');
  }

  async onApplicationShutdown(): Promise<void> {
    await this.$disconnect();
  }

  async onApplicationHealthCheck(): Promise<true> {
    await this.$executeRawUnsafe('select 1');
    return true;
  }
}
