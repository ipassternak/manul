import {
  DynamicModule,
  Inject,
  InjectionToken,
  Module,
  OptionalFactoryDependency,
} from '@nestjs/common';
import { RedisOptions } from 'ioredis';

import { RedisService } from './redis.service';

export interface RedisModuleOptions {
  createOptionsFactory: (...args: never[]) => RedisOptions;
  createOptionsInject?: (InjectionToken | OptionalFactoryDependency)[];
  connectionName?: string;
}

@Module({})
export class RedisModule {
  static getRedisServiceToken(connectionName = 'default'): string {
    return `${RedisService.name}_${connectionName}`;
  }

  static getOptionsToken(connectionName = 'default'): string {
    return `${RedisService.name}_Options_${connectionName}`;
  }

  static forRootAsync(options: RedisModuleOptions): DynamicModule {
    return {
      global: true,
      module: RedisModule,
      providers: [
        {
          provide: RedisModule.getOptionsToken(options.connectionName),
          useFactory: options.createOptionsFactory,
          inject: options.createOptionsInject,
        },
        {
          provide: RedisModule.getRedisServiceToken(options.connectionName),
          useFactory: (options: RedisOptions) => new RedisService(options),
          inject: [RedisModule.getOptionsToken(options.connectionName)],
        },
      ],
      exports: [RedisModule.getRedisServiceToken(options.connectionName)],
    };
  }
}

export const InjectRedisService = (
  connectionName?: string,
): PropertyDecorator & ParameterDecorator =>
  Inject(RedisModule.getRedisServiceToken(connectionName));
