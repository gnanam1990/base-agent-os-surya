import { YieldOpt } from '@surya/core';

interface MorphoMarket {
  address: string;
  loanAsset: { symbol: string };
  collateralAsset: { symbol: string };
  state: { supplyApy: number };
  totalValueLockedUSD: number;
}

const MORPHO_API = 'https://blue-api.morpho.org/graphql';

export async function fetchMorphoMarkets(): Promise<YieldOpt[]> {
  const query = `{
    markets(first: 50, orderBy: TotalValueLockedUSD, orderDirection: desc, where: { chainId: 8453 }) {
      address
      loanAsset { symbol }
      collateralAsset { symbol }
      state { supplyApy }
      totalValueLockedUSD
    }
  }`;

  try {
    const resp = await fetch(MORPHO_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });

    if (!resp.ok) return [];
    const data = await resp.json() as { data?: { markets?: MorphoMarket[] } };
    const markets: MorphoMarket[] = data?.data?.markets ?? [];

    return markets
      .filter((m) => m.totalValueLockedUSD > 0)
      .map((m) => ({
        venue: 'morpho' as const,
        pool_address: m.address.toLowerCase() as `0x${string}`,
        assets: [m.loanAsset.symbol, m.collateralAsset.symbol],
        apr_bps: Math.round(m.state.supplyApy * 100),
        tvl_usd: m.totalValueLockedUSD,
        risk_score: 0,
        audit_status: 'unaudited' as const,
        updated_at: Math.floor(Date.now() / 1000),
      }));
  } catch {
    return [];
  }
}
