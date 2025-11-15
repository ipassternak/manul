import { z } from 'zod/v4';

const SwaggerConfigSchema = z
  .object({
    enabled: z.coerce.boolean().default(false),
    title: z.string().default('Swagger'),
    description: z.string().default(''),
    version: z.string().default('1.0'),
    route: z.string().default('/swagger'),
  })
  .prefault({});

const HealthCheckConfigSchema = z
  .object({
    enabled: z.coerce.boolean().default(true),
  })
  .prefault({});

export const ServerConfigSchema = z
  .object({
    port: z.coerce.number().int().min(1).max(65535).default(80),
    host: z.string().default('0.0.0.0'),
    logLevel: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    swagger: SwaggerConfigSchema,
    healthCheck: HealthCheckConfigSchema,
    gracefulShutdownTimeout: z.coerce.number().int().min(0).default(5000),
  })
  .prefault({});
