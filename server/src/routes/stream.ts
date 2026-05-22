import { Hono } from 'hono';
import { getRedis } from '../redis';
import { streamSSE } from 'hono/streaming';

export const streamRoutes = new Hono();

streamRoutes.get('/', async (c) => {
    return streamSSE(c, async (stream) => {
        const r = await getRedis();
        let lastId = '$';
        while (true) {
            try {
                const result = await r.xRead({ key: 'cassandra:signals:anchored', id: lastId }, { COUNT: 10, BLOCK: 5000 });
                if (!result) continue;
                for (const s of result) {
                    for (const msg of s.messages) {
                        lastId = msg.id;
                        await stream.writeSSE({ data: JSON.stringify(msg.message), event: 'signal', id: msg.id });
                    }
                }
            } catch (e) {
                console.error('stream error', e);
                await stream.writeSSE({ data: JSON.stringify({ error: String(e) }), event: 'error' });
                await new Promise((r) => setTimeout(r, 2000));
            }
        }
    });
});
