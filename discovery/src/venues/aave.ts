import { YieldOpt } from '@surya/core';

interface AaveReserve {
  symbol: string;
  underlyingAsset: string;
  liquidityRate: string;
  totalLiquidityUSD: number;
}

const AAVE_API = 'https://aave-api-v2.aave.com/data/markets-data';

export async function fetchAavePools(): Promise<YieldOpt[]> {
  try {
    const resp = await fetch(`${AAVE_API}?chainId=8453`);
    if (!resp.ok) return [];
    const data = await resp.json() as { reserves?: AaveReserve[] };
    const reserves: AaveReserve[] = data?.reserves ?? [];

    return reserves
      .filter((r) => r.totalLiquidityUSD > 0)
      .map((r) => {
        const liquidityRate = parseFloat(r.liquidityRate);
        const aprBps = Math.round((liquidityRate / 1e27) * 10000 * 100);

        return {
          venue: 'aave' as const,
          pool_address: r.underlyingAsset.toLowerCase() as `0x${string}`,
          assets: [r.symbol],
          apr_bps: Math.max(aprBps, 0),
          tvl_usd: r.totalLiquidityUSD,
          risk_score: 0,
          audit_status: 'unaudited' as const,
          updated_at: Math.floor(Date.now() / 1000),
        };
      });
  } catch {
    return [];
  }
}
