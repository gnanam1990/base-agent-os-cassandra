import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { ethers } from 'ethers';
import { cassandraRegistryAbi, RESOLUTION_SCHEMA } from '@cassandra/core';
import { attest } from '@cassandra/eas-attest';
import { getRedis } from '../redis';

const CHALLENGE_WINDOW = parseInt(process.env.CHALLENGE_WINDOW_SECONDS || '21600', 10);
const POLY_DATA = process.env.POLYMARKET_DATA_API || 'https://gamma-api.polymarket.com';

interface Dispute { signal_id: string; status: 'open' | 'resolved' | 'dismissed'; }

function loadDisputes(): Set<string> {
    try {
        const raw = fs.readFileSync(path.join(process.cwd(), 'ops/disputes.json'), 'utf-8');
        const arr: Dispute[] = JSON.parse(raw);
        return new Set(arr.filter((d) => d.status === 'open').map((d) => d.signal_id));
    } catch {
        return new Set();
    }
}

async function resolveMarketOutcome(marketId: string): Promise<{ outcome: 'YES'|'NO'|'EXPIRED'; resolvedAt: number } | null> {
    try {
        const r = await fetch(`${POLY_DATA}/markets/${marketId}`);
        if (!r.ok) return null;
        const m = await r.json() as any;
        if (!m.closed) return null;
        const outcome = m.winningOutcome === 1 ? 'YES' : m.winningOutcome === 0 ? 'NO' : null;
        if (!outcome) return null;
        return { outcome, resolvedAt: parseInt(m.closedTime || '0', 10) || Math.floor(Date.now()/1000) };
    } catch {
        return null;
    }
}

async function main() {
    const rpc = process.env.BASE_MAINNET_RPC!;
    const pk = process.env.AGENT_PK!;
    const registryAddr = process.env.CASSANDRA_REGISTRY_ADDR!;
    const resSchema = process.env.EAS_SCHEMA_UID_RESOLUTION!;
    const provider = new ethers.JsonRpcProvider(rpc);
    const wallet = new ethers.Wallet(pk, provider);
    const registry = new ethers.Contract(registryAddr, cassandraRegistryAbi, wallet);
    const r = await getRedis();

    console.log('resolver running');
    while (true) {
        try {
            const disputes = loadDisputes();
            // Query SignalRecorded events
            const filter = registry.filters.SignalRecorded();
            const events = await registry.queryFilter(filter, -50000); // recent ~50k blocks
            for (const ev of events) {
                const id = (ev as any).args[0] as string;
                if (disputes.has(id)) continue;
                const meta = await registry.signals(id);
                if (meta.resolved) continue;

                // Load signal payload from anchored stream / hash
                const deep = await r.hGetAll(`cassandra:signal:${id}:deep`);
                if (!deep || !deep.payload) continue;
                const sig = JSON.parse(deep.payload);

                const now = Math.floor(Date.now() / 1000);

                if (now > sig.expires_at) {
                    // expired without market resolution
                    await registry.resolveSignal(id, 0);
                    console.log('expired', id);
                    continue;
                }

                const outcome = await resolveMarketOutcome(sig.market_id);
                if (!outcome) continue;
                if ((now - outcome.resolvedAt) < CHALLENGE_WINDOW) continue;

                const pnlBps = (outcome.outcome === sig.side) ? 10000 : -10000;
                const tx = await registry.resolveSignal(id, pnlBps);
                await tx.wait(1);

                // Attest resolution
                await attest({
                    rpcUrl: rpc,
                    privateKey: pk,
                    schemaUID: resSchema,
                    recipient: '0x0000000000000000000000000000000000000000',
                    schemaString: RESOLUTION_SCHEMA,
                    data: [
                        { name: 'signalId', value: id, type: 'bytes32' },
                        { name: 'outcome', value: outcome.outcome === 'YES' ? 0 : 1, type: 'uint8' },
                        { name: 'pnlBps', value: pnlBps, type: 'int32' },
                        { name: 'resolvedAt', value: now, type: 'uint32' },
                    ],
                });
                console.log('resolved', id, outcome.outcome, pnlBps);
            }
        } catch (e) {
            console.error('resolver loop error', e);
        }
        await new Promise((r) => setTimeout(r, 5 * 60 * 1000)); // 5 min
    }
}

main().catch((e) => { console.error(e); process.exit(1); });
