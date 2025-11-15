import {
  BeforeApplicationShutdown,
  Injectable,
  OnApplicationBootstrap,
} from '@nestjs/common';
import Redis, { RedisOptions } from 'ioredis';

@Injectable()
export class RedisService
  extends Redis
  implements OnApplicationBootstrap, BeforeApplicationShutdown
{
  constructor(options: RedisOptions) {
    super({
      ...options,
      lazyConnect: true,
    });
  }

  async onApplicationBootstrap(): Promise<void> {
    await this.connect();
  }

  async beforeApplicationShutdown(): Promise<void> {
    await this.quit();
  }
}
