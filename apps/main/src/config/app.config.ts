import { z } from 'zod/v4';

export const AppConfigSchema = z.object({
  app: z.object({}).prefault({}),
});

export type AppConfig = z.infer<typeof AppConfigSchema>;
