import { keccak256, toHex } from 'viem';

/**
 * Deterministic signal ID computation. MUST match the Rust engine's implementation
 * byte-for-byte. The Rust side uses sha3::Keccak256 of the UTF-8 bytes of the same
 * preimage format.
 *
 * Preimage: `<marketId>|<timestamp>|<bucket>`
 */
export function computeSignalId(
  marketId: string,
  timestamp: number,
  bucket: string,
): `0x${string}` {
  const preimage = `${marketId}|${timestamp}|${bucket}`;
  return keccak256(toHex(preimage));
}

/** Convert price in 0..1 to basis points 0..10000. */
export function priceToBps(price: number): number {
  if (price < 0 || price > 1) throw new Error('price must be in [0,1]');
  return Math.round(price * 10000);
}

/** Convert basis points 0..10000 to price in 0..1. */
export function bpsToPrice(bps: number): number {
  if (bps < 0 || bps > 10000) throw new Error('bps must be in [0,10000]');
  return bps / 10000;
}
