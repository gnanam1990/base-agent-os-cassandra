import { z } from 'zod';

export const SideSchema = z.enum(['YES', 'NO']);
export type Side = z.infer<typeof SideSchema>;

export const WhaleSignatureSchema = z.object({
  wallet: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  realized_pnl_usd: z.number(),
  position_size_usd: z.number(),
  position_count_30d: z.number().int(),
});
export type WhaleSignature = z.infer<typeof WhaleSignatureSchema>;

export const SignalSchema = z.object({
  id: z.string().regex(/^0x[a-fA-F0-9]{64}$/),
  market_id: z.string(),
  question: z.string(),
  side: SideSchema,
  entry_price: z.number().min(0).max(1),
  target_price: z.number().min(0).max(1),
  confidence: z.number().min(0).max(100),
  reasoning: z.string(),
  whale_signature: WhaleSignatureSchema.nullable(),
  expires_at: z.number().int(),
  hedged_on_base: z.boolean(),
});
export type Signal = z.infer<typeof SignalSchema>;
