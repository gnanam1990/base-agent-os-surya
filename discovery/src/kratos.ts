import { AuditStatus } from '@surya/core';

const AUDIT_ALLOWLIST: Record<string, AuditStatus> = {
  // Aerodrome core contracts (audited by Spearbit)
  '0x6cb49e1ef0e7e4c76c26a22f6c7ec7e7e15c5d8e': 'audited-3p',
  '0xcF77a3Ba9A5CA399B7c97c74d54e5b1Beb874E43': 'audited-3p',
  // Aave V3 (audited by Trail of Bits, OpenZeppelin)
  '0xA238Dd80C259a72e81d7e4664a9801593F98d1c5': 'audited-3p',
  // Morpho Blue (audited by Spearbit, Cantina)
  '0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb': 'audited-3p',
};

export async function checkKratosAudit(poolAddress: string): Promise<AuditStatus> {
  const normalized = poolAddress.toLowerCase();

  // Check allowlist first
  if (AUDIT_ALLOWLIST[normalized]) {
    return AUDIT_ALLOWLIST[normalized];
  }

  // Try Kratos API
  const KRATOS_URL = typeof process !== 'undefined' ? process.env.KRATOS_URL : undefined;
  if (!KRATOS_URL) return 'unaudited';

  try {
    const resp = await fetch(`${KRATOS_URL}/api/audits/by-target/${poolAddress}`);
    if (!resp.ok) return 'unaudited';
    const data = await resp.json() as { severity?: number; tier?: number };
    if (data.severity === 0 && data.tier && data.tier >= 1) return 'kratos-clean';
    return 'unaudited';
  } catch {
    return 'unaudited';
  }
}
