import { paymentMiddleware } from 'x402-hono';
import { facilitator } from '@coinbase/x402';

const wallet = (process.env.AGENT_WALLET || '0x0000000000000000000000000000000000000000') as `0x${string}`;

/**
 * x402 payment middleware.
 *
 * Route patterns use x402's bracket syntax for path params ([id]); x402-hono does
 * NOT understand Hono's colon (:id) form, so colon patterns never match real request
 * paths and would fall through unpaid. Each route is pinned to Base mainnet, and the
 * Coinbase CDP facilitator is used so verification/settlement happen on mainnet
 * (the x402-hono default facilitator only supports base-sepolia testnet).
 *
 * Requires CDP_API_KEY_ID and CDP_API_KEY_SECRET in the environment.
 */
export const x402 = paymentMiddleware(
  wallet,
  {
    'GET /api/signals/latest': { price: '$0.50', network: 'base' },
    'GET /api/signals/stream': { price: '$5.00', network: 'base' },
    'GET /api/signals/[id]/deep': { price: '$10.00', network: 'base' },
    'POST /api/signals/[id]/hedge': { price: '$20.00', network: 'base' },
  },
  facilitator,
);
