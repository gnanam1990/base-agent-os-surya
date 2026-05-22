import { z } from 'zod';

export const VenueSchema = z.enum(['aerodrome', 'morpho', 'aave', 'pendle', 'beefy', 'extrafi']);
export type Venue = z.infer<typeof VenueSchema>;

export const AuditStatusSchema = z.enum(['kratos-clean', 'audited-3p', 'unaudited']);
export type AuditStatus = z.infer<typeof AuditStatusSchema>;

export const YieldOptSchema = z.object({
  venue: VenueSchema,
  pool_address: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  assets: z.array(z.string()),
  apr_bps: z.number().int().min(0),
  tvl_usd: z.number(),
  risk_score: z.number().int().min(0).max(100),
  audit_status: AuditStatusSchema,
  updated_at: z.number().int(),
});
export type YieldOpt = z.infer<typeof YieldOptSchema>;

export const StrategySchema = z.object({
  strategy_id: z.string().regex(/^0x[a-fA-F0-9]{64}$/),
  user: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  total_capital_usd: z.number(),
  assets: z.array(z.object({ token: z.string(), amount: z.string() })),
  risk_tolerance: z.number().int().min(0).max(100),
  target_apr_bps: z.number().int(),
  max_venues: z.number().int().min(1).max(10),
  auto_rebalance: z.boolean(),
  rebalance_threshold_bps: z.number().int(),
});
export type Strategy = z.infer<typeof StrategySchema>;

export const AllocationSchema = z.object({
  venue: VenueSchema,
  pool_address: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  amount_usd: z.number(),
  expected_apr_bps: z.number().int(),
});
export type Allocation = z.infer<typeof AllocationSchema>;
