import { z } from 'zod/v4';

import { ServerConfigSchema } from './server.schema';

export const CoreConfigSchema = z.object({
  core: z
    .object({
      appId: z.string().default(''),
      server: ServerConfigSchema,
    })
    .prefault({}),
});

export type CoreConfig = z.infer<typeof CoreConfigSchema>;
