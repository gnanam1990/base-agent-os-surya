import type { Strategy, YieldOpt, Allocation } from '@surya/core';

export interface OptimizeOptions {
  diversification_cap_bps?: number;  // max share of total any single venue can hold (default 4000 = 40%)
}

export function optimize(strategy: Strategy, opts: YieldOpt[], options: OptimizeOptions = {}): Allocation[] {
  const cap = options.diversification_cap_bps ?? 4000;
  const maxPerVenue = (strategy.total_capital_usd * cap) / 10000;

  // Filter by risk tolerance
  const eligible = opts.filter((o) => o.risk_score <= strategy.risk_tolerance);

  // Sort by APR desc
  eligible.sort((a, b) => b.apr_bps - a.apr_bps);

  // Greedy allocation with diversification cap
  const allocations: Allocation[] = [];
  let remaining = strategy.total_capital_usd;
  for (const opt of eligible) {
    if (allocations.length >= strategy.max_venues) break;
    if (remaining <= 0) break;
    const alloc = Math.min(maxPerVenue, remaining, opt.tvl_usd * 0.01); // cap at 1% of pool TVL to avoid slippage
    if (alloc < 10) continue; // skip tiny amounts
    allocations.push({
      venue: opt.venue,
      pool_address: opt.pool_address,
      amount_usd: alloc,
      expected_apr_bps: opt.apr_bps,
    });
    remaining -= alloc;
  }

  return allocations;
}

export function blendedAPR(allocations: Allocation[]): number {
  const totalUsd = allocations.reduce((s, a) => s + a.amount_usd, 0);
  if (totalUsd === 0) return 0;
  return allocations.reduce((s, a) => s + (a.amount_usd * a.expected_apr_bps), 0) / totalUsd;
}
