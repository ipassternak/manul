import { setTimeout } from 'node:timers/promises';

import { INestApplication, Logger } from '@nestjs/common';

export interface GracefulShutdownOptions {
  app: INestApplication;
  logger: Logger;
  timeout?: number;
}

const SIGNALS: NodeJS.Signals[] = ['SIGINT', 'SIGTERM'];
const DEFAULT_TIMEOUT = 5000;

export const gracefulShutdown = (options: GracefulShutdownOptions): void => {
  const { app, logger, timeout = DEFAULT_TIMEOUT } = options;

  let isShuttingDown = false;

  const shutdown = (error?: unknown): void => {
    if (isShuttingDown) return;

    isShuttingDown = true;

    if (error)
      logger.fatal({
        msg: 'Application encountered a fatal error',
        error:
          error instanceof Error ? { ...error, message: error.message } : error,
      });

    void (async () => {
      const timedout = await Promise.race([
        app.close().then(() => false),
        setTimeout(timeout).then(() => true),
      ]);

      if (error) {
        app.flushLogs();
        logger.fatal(
          `Application shut down ${timedout ? 'on a fatal error with timeout' : 'on a fatal error'}`,
        );
        process.exit(1);
      } else {
        logger.log(
          `Application shut down ${timedout ? 'with timeout' : 'gracefully'}`,
        );
        app.flushLogs();
        process.exit(0);
      }
    })();
  };

  for (const signal of SIGNALS)
    process.on(signal, () => {
      shutdown();
    });
  process.on('uncaughtException', shutdown);
  process.on('unhandledRejection', shutdown);
};
