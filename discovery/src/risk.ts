import { YieldOpt, AuditStatus } from '@surya/core';

export function scoreRisk(opt: Partial<YieldOpt>): number {
  let score = 0;

  // TVL gates
  if (opt.tvl_usd! < 100_000) score += 50;
  else if (opt.tvl_usd! < 1_000_000) score += 30;
  else if (opt.tvl_usd! < 10_000_000) score += 10;

  // Audit gates
  if (opt.audit_status === 'unaudited') score += 40;
  else if (opt.audit_status === 'audited-3p') score += 10;
  // 'kratos-clean' adds 0

  // Venue category penalty for complex strategies
  if (opt.venue === 'extrafi' || opt.venue === 'pendle') score += 20;

  // APR sanity: anomalously high APR is suspicious
  if (opt.apr_bps! > 50_000) score += 30; // > 500% APR is sus

  return Math.min(score, 100);
}
