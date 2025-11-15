import { z } from 'zod/v4';

const DbModuleConfigSchema = z.object({
  url: z.url(),
});

export const DbConfigSchema = z.object({
  db: z
    .object({
      main: DbModuleConfigSchema.clone().prefault({
        url: 'postgres://postgres@localhost:5432/main',
      }),
    })
    .prefault({}),
});

export type DbConfig = z.infer<typeof DbConfigSchema>;
