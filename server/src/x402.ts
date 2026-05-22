import { paymentMiddleware } from 'x402-hono';

const wallet = (process.env.AGENT_WALLET || '0x0000000000000000000000000000000000000000') as `0x${string}`;

/**
 * x402 middleware. Routes mapped to USD prices.
 * Facilitator is Base mainnet (never testnet).
 */
export const x402 = paymentMiddleware(
  wallet,
  {
    'GET /api/signals/latest': '$0.50',
    'GET /api/signals/stream': '$5.00',
    'GET /api/signals/:id/deep': '$10.00',
    'POST /api/signals/:id/hedge': '$20.00',
  }
);
