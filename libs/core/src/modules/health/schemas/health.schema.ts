import z from 'zod/v4';

export const HealthCheckStatusSchema = z.enum(['healthy', 'unhealthy']);

export type HealthCheckStatus = z.infer<typeof HealthCheckStatusSchema>;

export const HealthCheckResultSchema = z.object({
  success: z.boolean().meta({
    description: 'True if status is healthy',
  }),
  status: HealthCheckStatusSchema.meta({
    description: 'The status of the health check',
  }),
});

export const HealthCheckResultJsonSchema: object = z.toJSONSchema(
  HealthCheckResultSchema,
);

export type HealthCheckResult = z.infer<typeof HealthCheckResultSchema>;

export const ReadinessCheckStatusSchema = z.enum([
  'ready',
  'not_ready',
  'shutting_down',
]);

export type ReadinessCheckStatus = z.infer<typeof ReadinessCheckStatusSchema>;

export const ReadinessCheckResultSchema = z.object({
  success: z.boolean().meta({
    description: 'True if status is ready',
  }),
  status: ReadinessCheckStatusSchema.meta({
    description: 'The status of the readiness check',
  }),
});

export const ReadinessCheckResultJsonSchema: object = z.toJSONSchema(
  ReadinessCheckResultSchema,
);

export type ReadinessCheckResult = z.infer<typeof ReadinessCheckResultSchema>;
