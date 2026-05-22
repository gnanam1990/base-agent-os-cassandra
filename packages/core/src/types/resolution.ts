import { z } from 'zod';

export const OutcomeSchema = z.enum(['WIN', 'LOSS', 'EXPIRED']);
export type Outcome = z.infer<typeof OutcomeSchema>;

export const SignalResolutionSchema = z.object({
  signal_id: z.string().regex(/^0x[a-fA-F0-9]{64}$/),
  outcome: OutcomeSchema,
  pnl_bps: z.number().int().min(-10000).max(10000),
  resolved_at: z.number().int(),
});
export type SignalResolution = z.infer<typeof SignalResolutionSchema>;
