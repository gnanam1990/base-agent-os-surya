import { describe, it, expect } from 'vitest';
import { optimize, blendedAPR } from '../src/index';
import type { Strategy, YieldOpt, Allocation } from '@surya/core';

const baseStrategy: Strategy = {
  strategy_id: '0x' + '1'.repeat(64),
  user: '0x' + 'a'.repeat(40),
  total_capital_usd: 10000,
  assets: [{ token: 'USDC', amount: '10000' }],
  risk_tolerance: 50,
  target_apr_bps: 500,
  max_venues: 3,
  auto_rebalance: true,
  rebalance_threshold_bps: 100,
};

function makeOpt(overrides: Partial<YieldOpt> = {}): YieldOpt {
  return {
    venue: 'aerodrome',
    pool_address: '0x' + 'b'.repeat(40),
    assets: ['USDC', 'WETH'],
    apr_bps: 1000,
    tvl_usd: 10_000_000,
    risk_score: 20,
    audit_status: 'audited-3p',
    updated_at: Math.floor(Date.now() / 1000),
    ...overrides,
  };
}

describe('optimize', () => {
  it('returns top APR allocations when all pass risk filter', () => {
    const opts = [
      makeOpt({ apr_bps: 2000, pool_address: '0x' + '1'.repeat(40) }),
      makeOpt({ apr_bps: 1500, pool_address: '0x' + '2'.repeat(40) }),
      makeOpt({ apr_bps: 1000, pool_address: '0x' + '3'.repeat(40) }),
    ];
    const result = optimize(baseStrategy, opts);
    expect(result).toHaveLength(3);
    expect(result[0].expected_apr_bps).toBe(2000);
    expect(result[1].expected_apr_bps).toBe(1500);
    expect(result[2].expected_apr_bps).toBe(1000);
  });

  it('respects diversification cap', () => {
    const opts = [
      makeOpt({ apr_bps: 2000, pool_address: '0x' + '1'.repeat(40) }),
      makeOpt({ apr_bps: 1500, pool_address: '0x' + '2'.repeat(40) }),
    ];
    const result = optimize(baseStrategy, opts, { diversification_cap_bps: 4000 });
    const maxPerVenue = (baseStrategy.total_capital_usd * 4000) / 10000;
    for (const a of result) {
      expect(a.amount_usd).toBeLessThanOrEqual(maxPerVenue);
    }
  });

  it('respects max_venues limit', () => {
    const opts = [
      makeOpt({ apr_bps: 2000, pool_address: '0x' + '1'.repeat(40) }),
      makeOpt({ apr_bps: 1500, pool_address: '0x' + '2'.repeat(40) }),
      makeOpt({ apr_bps: 1000, pool_address: '0x' + '3'.repeat(40) }),
      makeOpt({ apr_bps: 500, pool_address: '0x' + '4'.repeat(40) }),
    ];
    const result = optimize(baseStrategy, opts);
    expect(result.length).toBeLessThanOrEqual(baseStrategy.max_venues);
  });

  it('allocations sum <= total_capital', () => {
    const opts = [
      makeOpt({ apr_bps: 2000, pool_address: '0x' + '1'.repeat(40) }),
      makeOpt({ apr_bps: 1500, pool_address: '0x' + '2'.repeat(40) }),
    ];
    const result = optimize(baseStrategy, opts);
    const total = result.reduce((s, a) => s + a.amount_usd, 0);
    expect(total).toBeLessThanOrEqual(baseStrategy.total_capital_usd);
  });

  it('returns empty for empty opts', () => {
    const result = optimize(baseStrategy, []);
    expect(result).toEqual([]);
  });

  it('returns empty when all opts exceed risk tolerance', () => {
    const opts = [
      makeOpt({ risk_score: 80, pool_address: '0x' + '1'.repeat(40) }),
      makeOpt({ risk_score: 90, pool_address: '0x' + '2'.repeat(40) }),
    ];
    const result = optimize({ ...baseStrategy, risk_tolerance: 30 }, opts);
    expect(result).toEqual([]);
  });

  it('skips allocations below $10', () => {
    const opts = [
      makeOpt({ apr_bps: 1000, tvl_usd: 100, pool_address: '0x' + '1'.repeat(40) }),
    ];
    const result = optimize({ ...baseStrategy, total_capital_usd: 100 }, opts);
    expect(result).toEqual([]);
  });

  it('handles single venue correctly', () => {
    const opts = [
      makeOpt({ apr_bps: 1000, pool_address: '0x' + '1'.repeat(40) }),
    ];
    const result = optimize({ ...baseStrategy, max_venues: 1 }, opts);
    expect(result).toHaveLength(1);
    expect(result[0].expected_apr_bps).toBe(1000);
  });
});

describe('blendedAPR', () => {
  it('returns 0 for empty allocations', () => {
    expect(blendedAPR([])).toBe(0);
  });

  it('computes weighted average correctly', () => {
    const allocations: Allocation[] = [
      { venue: 'aerodrome', pool_address: '0x' + '1'.repeat(40), amount_usd: 6000, expected_apr_bps: 1000 },
      { venue: 'morpho', pool_address: '0x' + '2'.repeat(40), amount_usd: 4000, expected_apr_bps: 2000 },
    ];
    const result = blendedAPR(allocations);
    // (6000 * 1000 + 4000 * 2000) / 10000 = 1400
    expect(result).toBe(1400);
  });

  it('handles single allocation', () => {
    const allocations: Allocation[] = [
      { venue: 'aerodrome', pool_address: '0x' + '1'.repeat(40), amount_usd: 5000, expected_apr_bps: 800 },
    ];
    expect(blendedAPR(allocations)).toBe(800);
  });
});
