import { z } from 'zod/v4';

export const RedisConfigSchema = z.object({
  host: z.string().default('127.0.0.1'),
  port: z.int().default(6379),
});

export type RedisConfig = z.infer<typeof RedisConfigSchema>;
