import { Hono } from 'hono';
import { ethers } from 'ethers';
import { cassandraRegistryAbi } from '@cassandra/core';

let cached: { data: any; expiresAt: number } | null = null;

export const reputationRoutes = new Hono();

reputationRoutes.get('/score', async (c) => {
    const now = Date.now();
    if (cached && cached.expiresAt > now) return c.json(cached.data);

    const rpc = process.env.BASE_MAINNET_RPC!;
    const addr = process.env.CASSANDRA_REGISTRY_ADDR!;
    if (!rpc || !addr) return c.json({ error: 'unconfigured' }, 500);

    const provider = new ethers.JsonRpcProvider(rpc);
    const contract = new ethers.Contract(addr, cassandraRegistryAbi, provider);

    const [score, totalSignals, resolvedSignals, cumulativePnlBps] = await Promise.all([
        contract.reputationScore(),
        contract.totalSignals(),
        contract.resolvedSignals(),
        contract.cumulativePnlBps(),
    ]);

    const data = {
        score_bps: Number(score),
        total_signals: Number(totalSignals),
        resolved_signals: Number(resolvedSignals),
        cumulative_pnl_bps: Number(cumulativePnlBps),
        win_rate_pct: Number(score) / 100,
        updated_at: now,
    };
    cached = { data, expiresAt: now + 60_000 };
    return c.json(data);
});

reputationRoutes.get('/breakdown', async (c) => {
    return c.json({
        note: 'v1 stub. Full breakdown comes after at least 50 resolved signals.',
        extreme_fade: { count: 0, win_rate: 0, avg_pnl_bps: 0 },
        conviction: { count: 0, win_rate: 0, avg_pnl_bps: 0 },
    });
});
