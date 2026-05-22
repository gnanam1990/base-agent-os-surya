export * from './venues/aerodrome';
export * from './venues/morpho';
export * from './venues/aave';
export * from './venues/pendle';
export * from './venues/beefy';
export * from './venues/extrafi';
export * from './risk';
export * from './kratos';

import { YieldOpt, Venue, AuditStatus } from '@surya/core';
import { fetchAerodromePools } from './venues/aerodrome';
import { fetchMorphoMarkets } from './venues/morpho';
import { fetchAavePools } from './venues/aave';
import { fetchPendleMarkets } from './venues/pendle';
import { fetchBeefyVaults } from './venues/beefy';
import { fetchExtraFiPools } from './venues/extrafi';
import { scoreRisk } from './risk';
import { checkKratosAudit } from './kratos';

export interface DiscoveryFilters {
  min_tvl_usd?: number;
  max_risk_score?: number;
  audit_status_in?: AuditStatus[];
  venues?: Venue[];
  assets?: string[];
}

export async function discoverAll(filters: DiscoveryFilters = {}): Promise<YieldOpt[]> {
  const all = (await Promise.allSettled([
    fetchAerodromePools(),
    fetchMorphoMarkets(),
    fetchAavePools(),
    fetchPendleMarkets(),
    fetchBeefyVaults(),
    fetchExtraFiPools(),
  ])).flatMap((r) => r.status === 'fulfilled' ? r.value : []);

  // Enrich with risk + audit
  const enriched = await Promise.all(all.map(async (o) => {
    const audit = await checkKratosAudit(o.pool_address);
    const risk = scoreRisk({ ...o, audit_status: audit });
    return { ...o, audit_status: audit, risk_score: risk };
  }));

  return enriched.filter((o) => {
    if (filters.min_tvl_usd && o.tvl_usd < filters.min_tvl_usd) return false;
    if (filters.max_risk_score !== undefined && o.risk_score > filters.max_risk_score) return false;
    if (filters.audit_status_in && !filters.audit_status_in.includes(o.audit_status)) return false;
    if (filters.venues && !filters.venues.includes(o.venue)) return false;
    if (filters.assets && !filters.assets.some((a) => o.assets.includes(a))) return false;
    return true;
  }).sort((a, b) => b.apr_bps - a.apr_bps);
}
