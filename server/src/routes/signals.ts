import { Hono } from 'hono';
import { getRedis } from '../redis';
import { SignalSchema } from '@cassandra/core';

const ANCHORED_STREAM = 'cassandra:signals:anchored';
const DELAY_SECONDS = 60;

export const signalRoutes = new Hono();

signalRoutes.get('/latest', async (c) => {
    const r = await getRedis();
    const now = Math.floor(Date.now() / 1000);
    const entries = await r.xRevRange(ANCHORED_STREAM, '+', '-', { COUNT: 50 });
    for (const e of entries) {
        const payload = e.message.payload;
        if (!payload) continue;
        try {
            const sig = JSON.parse(payload);
            const parsed = SignalSchema.safeParse(sig);
            if (!parsed.success) continue;
            // 60s delay for the cheap tier
            const recordedAt = parseInt(e.message.recorded_at || '0', 10);
            if (recordedAt && (now - recordedAt) < DELAY_SECONDS) continue;
            if (parsed.data.expires_at < now) continue;
            return c.json(parsed.data);
        } catch {
            continue;
        }
    }
    return c.json({ error: 'no_active_signal' }, 404);
});

signalRoutes.get('/:id/deep', async (c) => {
    const id = c.req.param('id');
    const r = await getRedis();
    const detail = await r.hGetAll(`cassandra:signal:${id}:deep`);
    if (!detail || Object.keys(detail).length === 0) {
        return c.json({ error: 'not_found' }, 404);
    }
    return c.json(detail);
});

signalRoutes.post('/:id/hedge', async (c) => {
    const id = c.req.param('id');
    const voucherId = crypto.randomUUID();
    const r = await getRedis();
    await r.set(`cassandra:voucher:${voucherId}`, JSON.stringify({ signal_id: id, status: 'pending_v2' }), { EX: 86400 * 30 });
    return c.json({ status: 'pending_v2', voucher_id: voucherId, note: 'Hedge execution scheduled. Stage 14 wires execution; for now this is a pre-paid voucher.' });
});
