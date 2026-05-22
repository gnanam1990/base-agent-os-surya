import { YieldOpt } from '@surya/core';

interface ExtraFiPool {
  address: string;
  name: string;
  assets: string[];
  apr: number;
  tvl: number;
}

const EXTRAFI_API = 'https://api.extrafi.finance/pools';

export async function fetchExtraFiPools(): Promise<YieldOpt[]> {
  try {
    const resp = await fetch(`${EXTRAFI_API}?chainId=8453`);
    if (!resp.ok) return [];
    const data = await resp.json() as { pools?: ExtraFiPool[] };
    const pools: ExtraFiPool[] = data?.pools ?? [];

    return pools
      .filter((p) => p.tvl > 0)
      .slice(0, 50)
      .map((p) => ({
        venue: 'extrafi' as const,
        pool_address: p.address.toLowerCase() as `0x${string}`,
        assets: p.assets,
        apr_bps: Math.round(p.apr * 100),
        tvl_usd: p.tvl,
        risk_score: 0,
        audit_status: 'unaudited' as const,
        updated_at: Math.floor(Date.now() / 1000),
      }));
  } catch {
    return [];
  }
}
