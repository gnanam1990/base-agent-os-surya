import { YieldOpt } from '@surya/core';

interface AerodromePool {
  address: string;
  token0: { symbol: string };
  token1: { symbol: string };
  reserve0: string;
  reserve1: string;
  volumeUSD: string;
  gauge?: { rewardRate: string };
  totalValueLockedUSD: string;
}

const SUBGRAPH_URL = 'https://api.thegraph.com/subgraphs/name/aerodrome-finance/aerodrome';

export async function fetchAerodromePools(): Promise<YieldOpt[]> {
  const query = `{
    pools(first: 50, orderBy: totalValueLockedUSD, orderDirection: desc) {
      address
      token0 { symbol }
      token1 { symbol }
      reserve0
      reserve1
      volumeUSD
      totalValueLockedUSD
      gauge { rewardRate }
    }
  }`;

  try {
    const resp = await fetch(SUBGRAPH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });

    if (!resp.ok) return [];
    const data = await resp.json() as { data?: { pools?: AerodromePool[] } };
    const pools: AerodromePool[] = data?.data?.pools ?? [];

    return pools
      .filter((p) => p.gauge?.rewardRate && parseFloat(p.totalValueLockedUSD) > 0)
      .map((p) => {
        const tvlUsd = parseFloat(p.totalValueLockedUSD);
        const rewardRatePerSec = parseFloat(p.gauge!.rewardRate);
        const aeroPriceUsd = 1.0;
        const aprBps = Math.round(
          (rewardRatePerSec * 86400 * 365 * aeroPriceUsd * 10000) / tvlUsd
        );

        return {
          venue: 'aerodrome' as const,
          pool_address: p.address.toLowerCase() as `0x${string}`,
          assets: [p.token0.symbol, p.token1.symbol],
          apr_bps: Math.max(aprBps, 0),
          tvl_usd: tvlUsd,
          risk_score: 0,
          audit_status: 'unaudited' as const,
          updated_at: Math.floor(Date.now() / 1000),
        };
      });
  } catch {
    return [];
  }
}
