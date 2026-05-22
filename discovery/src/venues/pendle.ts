import { YieldOpt } from '@surya/core';

interface PendleMarket {
  address: string;
  name: string;
  pt: { address: string; symbol: string };
  yt: { address: string; symbol: string };
  impliedApy: number;
  totalValueLockedUSD: number;
}

const PENDLE_API = 'https://api-v2.pendle.finance/core/v1/8453/markets';

export async function fetchPendleMarkets(): Promise<YieldOpt[]> {
  try {
    const resp = await fetch(PENDLE_API);
    if (!resp.ok) return [];
    const data = await resp.json() as { markets?: PendleMarket[] };
    const markets: PendleMarket[] = data?.markets ?? [];

    return markets
      .filter((m) => m.totalValueLockedUSD > 0)
      .map((m) => ({
        venue: 'pendle' as const,
        pool_address: m.address.toLowerCase() as `0x${string}`,
        assets: [m.pt.symbol, m.yt.symbol],
        apr_bps: Math.round(m.impliedApy * 100),
        tvl_usd: m.totalValueLockedUSD,
        risk_score: 0,
        audit_status: 'unaudited' as const,
        updated_at: Math.floor(Date.now() / 1000),
      }));
  } catch {
    return [];
  }
}
