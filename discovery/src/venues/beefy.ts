import { YieldOpt } from '@surya/core';

interface BeefyVault {
  id: string;
  name: string;
  chain: string;
  platformId: string;
  token: string;
  tokenAddress: string;
  earnedTokenAddress: string;
  earnApr: number;
  totalValueLocked: number;
}

const BEEFY_API = 'https://api.beefy.finance/vaults';

export async function fetchBeefyVaults(): Promise<YieldOpt[]> {
  try {
    const resp = await fetch(BEEFY_API);
    if (!resp.ok) return [];
    const data = await resp.json() as BeefyVault[] | Record<string, unknown>;
    const vaults: BeefyVault[] = (Array.isArray(data) ? data : []).filter(
      (v: BeefyVault) => v.chain === 'base' && v.totalValueLocked > 0
    );

    return vaults.slice(0, 50).map((v) => ({
      venue: 'beefy' as const,
      pool_address: v.earnedTokenAddress.toLowerCase() as `0x${string}`,
      assets: [v.token],
      apr_bps: Math.round(v.earnApr * 100),
      tvl_usd: v.totalValueLocked,
      risk_score: 0,
      audit_status: 'unaudited' as const,
      updated_at: Math.floor(Date.now() / 1000),
    }));
  } catch {
    return [];
  }
}
