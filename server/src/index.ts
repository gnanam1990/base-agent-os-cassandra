import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { x402 } from './x402';
import { signalRoutes } from './routes/signals';
import { reputationRoutes } from './routes/reputation';
import { streamRoutes } from './routes/stream';

const app = new Hono();

// Single payment gate for every paid signals route. The wildcard already covers
// /api/signals/:id/hedge; a second app.use for it would run the x402 middleware
// twice and attempt to settle the same payment twice.
app.use('/api/signals/*', x402);

app.route('/api/signals', signalRoutes);
app.route('/api/signals/stream', streamRoutes);
app.route('/api/reputation', reputationRoutes);

app.get('/health', (c) => c.json({
    ok: true,
    version: '0.1.0',
    uptime: process.uptime(),
}));

app.get('/openapi.json', (c) => c.json({
    openapi: '3.1.0',
    info: { title: 'Cassandra API', version: '0.1.0' },
    paths: {
        '/api/signals/latest': { get: { summary: 'Latest active signal ($0.50)' } },
        '/api/signals/stream': { get: { summary: 'SSE stream ($5.00/h)' } },
        '/api/signals/:id/deep': { get: { summary: 'Deep signal info ($10.00)' } },
        '/api/signals/:id/hedge': { post: { summary: 'Hedge voucher ($20.00)' } },
        '/api/reputation/score': { get: { summary: 'Free reputation score' } },
        '/api/reputation/breakdown': { get: { summary: 'Signal breakdown by bucket' } },
    },
}));

const port = parseInt(process.env.PORT_API || '3030', 10);
serve({ fetch: app.fetch, port });
console.log(`Cassandra API listening on :${port}`);
