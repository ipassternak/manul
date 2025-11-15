import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';

import { CoreConfig } from '@lib/core/config/core.schema';
import { CoreExceptionFilter } from '@lib/core/core.exception-filter';
import { gracefulShutdown } from '@lib/core/utils/graceful-shutown';

import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  app.set('trust proxy', true);

  const configService = app.get<ConfigService<CoreConfig, true>>(ConfigService);
  const coreConfig = configService.get('core', { infer: true });
  const serverConfig = coreConfig.server;
  const swaggerConfig = serverConfig.swagger;

  const exceptionFilter = new CoreExceptionFilter({
    appId: coreConfig.appId,
  });

  app.useGlobalFilters(exceptionFilter);

  const logger = app.get(Logger);

  app.useLogger(logger);

  gracefulShutdown({
    app,
    logger: app.get(Logger),
    timeout: serverConfig.gracefulShutdownTimeout,
  });

  if (swaggerConfig.enabled) {
    const options = new DocumentBuilder()
      .addBearerAuth()
      .setTitle(swaggerConfig.title)
      .setDescription(swaggerConfig.description)
      .setVersion(swaggerConfig.version)
      .build();

    const document = SwaggerModule.createDocument(app, options);
    SwaggerModule.setup(swaggerConfig.route, app, document, {
      swaggerOptions: {
        tagsSorter: 'alpha',
        operationsSorter: 'alpha',
      },
    });
  }

  await app.listen(serverConfig.port, serverConfig.host);

  if (swaggerConfig.enabled)
    logger.log(
      `Swagger available at http://localhost:${serverConfig.port}${swaggerConfig.route}`,
    );
}

void bootstrap();
