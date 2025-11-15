import { DynamicModule, Module, RequestMethod } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { ZodObject, z } from 'zod/v4';

import { CoreConfig, CoreConfigSchema } from './config/core.schema';
import { CoreService } from './core.service';
import { ConfigException } from './exception';
import { HealthModule } from './modules/health/health.module';
import { LoadConfigOptions, loadConfig } from './utils/config';

export interface CoreModuleOptions {
  config: CoreConfig;
}

@Module({})
export class CoreModule {
  static config(
    schemas: ZodObject[],
    options: LoadConfigOptions = {},
  ): CoreConfig {
    const ConfigSchema = z.object(
      schemas.reduce(
        (shapes, schema) => ({ ...shapes, ...schema.shape }),
        CoreConfigSchema.shape,
      ),
    );

    const envNamespaces = Object.keys(ConfigSchema.def.shape);

    try {
      return loadConfig({
        validate: (config: Record<string, unknown>) => {
          const result = ConfigSchema.safeParse(config);

          if (!result.success) {
            throw new ConfigException({
              message: 'invalid configuration',
              context: {
                errors: z
                  .prettifyError(result.error)
                  .split('✖ ')
                  .map((message) => message.replace('\n', ''))
                  .filter((message) => message !== ''),
              },
            });
          }

          return result.data;
        },
        envNamespaces,
        ...options,
      });
    } catch (error) {
      const message = ConfigException.prettify(error);
      process.stderr.write(`${message}\n`);
      process.exit(1);
    }
  }

  static forRoot(options: CoreModuleOptions): DynamicModule {
    const { config } = options;

    return {
      module: CoreModule,
      global: true,
      imports: [
        ConfigModule.forRoot({
          ignoreEnvFile: true,
          skipProcessEnv: true,
          validatePredefined: false,
          load: [() => config],
        }),
        LoggerModule.forRootAsync({
          useFactory: (configService: ConfigService<CoreConfig, true>) => ({
            pinoHttp: {
              level: configService.get('core.server.logLevel', { infer: true }),
            },
            exclude: [
              { method: RequestMethod.GET, path: 'healthz' },
              { method: RequestMethod.GET, path: 'readyz' },
            ],
          }),
          inject: [ConfigService],
        }),
        HealthModule.forRoot(config),
      ],
      providers: [CoreService, ConfigService],
      exports: [CoreService, ConfigService],
    };
  }
}
