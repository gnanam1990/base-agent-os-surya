/** EAS deployment addresses on Base mainnet (chainId 8453). */
export const EAS_BASE_ADDRESS = '0x4200000000000000000000000000000000000021' as const;
export const EAS_SCHEMA_REGISTRY_BASE = '0x4200000000000000000000000000000000000020' as const;

/** Surya's primary EAS schema string. Register once via packages/eas-attest. */
export const PRIMARY_SCHEMA = 'string venue,address pool,uint256 apr_bps,uint256 tvl_usd,uint256 risk_score,string audit_status,uint256 timestamp' as const;
