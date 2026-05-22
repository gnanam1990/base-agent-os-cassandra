/**
 * EAS deployment addresses on Base mainnet (chainId 8453).
 * Source: https://docs.attest.org/docs/quick--start/contracts
 */
export const EAS_BASE_ADDRESS = '0x4200000000000000000000000000000000000021' as const;
export const EAS_SCHEMA_REGISTRY_BASE = '0x4200000000000000000000000000000000000020' as const;

/**
 * Cassandra's EAS schema strings. Register once via packages/eas-attest scripts/register-schemas.ts.
 * After registration, the returned UIDs go into .env as EAS_SCHEMA_UID_SIGNAL and
 * EAS_SCHEMA_UID_RESOLUTION.
 */
export const SIGNAL_SCHEMA =
  'bytes32 signalId, string marketId, uint8 side, uint16 entryBps, uint16 targetBps, uint8 confidence, uint32 expiresAt' as const;

export const RESOLUTION_SCHEMA =
  'bytes32 signalId, uint8 outcome, int32 pnlBps, uint32 resolvedAt' as const;
