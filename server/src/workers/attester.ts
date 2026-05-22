import 'dotenv/config';
import { ethers } from 'ethers';
import { cassandraRegistryAbi, SIGNAL_SCHEMA, SignalSchema, priceToBps } from '@cassandra/core';
import { attest } from '@cassandra/eas-attest';
import { getRedis } from '../redis';

const INPUT_STREAM = 'cassandra:signals';
const OUTPUT_STREAM = 'cassandra:signals:anchored';
const GROUP = 'attester';
const CONSUMER = 'attester-1';

async function main() {
    const r = await getRedis();
    try { await r.xGroupCreate(INPUT_STREAM, GROUP, '$', { MKSTREAM: true }); } catch {}

    const rpc = process.env.BASE_MAINNET_RPC!;
    const pk = process.env.AGENT_PK!;
    const registryAddr = process.env.CASSANDRA_REGISTRY_ADDR!;
    const schemaUID = process.env.EAS_SCHEMA_UID_SIGNAL!;
    if (!rpc || !pk || !registryAddr || !schemaUID) throw new Error('env unconfigured');

    const provider = new ethers.JsonRpcProvider(rpc);
    const wallet = new ethers.Wallet(pk, provider);
    const registry = new ethers.Contract(registryAddr, cassandraRegistryAbi, wallet);

    console.log('attester running');
    while (true) {
        const reply = await r.xReadGroup(GROUP, CONSUMER, { key: INPUT_STREAM, id: '>' }, { COUNT: 5, BLOCK: 5000 });
        if (!reply) continue;
        for (const { messages } of reply) {
            for (const m of messages) {
                try {
                    const sig = SignalSchema.parse(JSON.parse(m.message.payload));

                    // Gas guard
                    const bal = await provider.getBalance(wallet.address);
                    if (bal < ethers.parseEther('0.001')) {
                        console.warn('gas guard: insufficient ETH, pausing');
                        await sendAlert('Cassandra attester: insufficient ETH');
                        await new Promise((r) => setTimeout(r, 60000));
                        continue;
                    }

                    // 1) EAS attest
                    const attUID = await attestSignal(sig);

                    // 2) Registry record
                    const txResp = await registry.recordSignal(sig.id, attUID);
                    const receipt = await txResp.wait(1);

                    // 3) Persist deep info + push to anchored stream
                    await r.hSet(`cassandra:signal:${sig.id}:deep`, {
                        payload: JSON.stringify(sig),
                        attestation_uid: attUID,
                        tx_hash: receipt.hash,
                        block_number: String(receipt.blockNumber),
                    });
                    await r.xAdd(OUTPUT_STREAM, '*', {
                        payload: JSON.stringify(sig),
                        recorded_at: String(Math.floor(Date.now() / 1000)),
                        attestation_uid: attUID,
                        tx_hash: receipt.hash,
                    }, { TRIM: { strategy: 'MAXLEN', strategyModifier: '~', threshold: 50000 } });

                    await r.xAck(INPUT_STREAM, GROUP, m.id);
                    console.log('anchored', sig.id, attUID, receipt.hash);
                } catch (e) {
                    console.error('attester error', m.id, e);
                    await r.xAck(INPUT_STREAM, GROUP, m.id); // ack to avoid loop; alert separately
                }
            }
        }
    }
}

async function attestSignal(sig: any): Promise<string> {
    return await attest({
        rpcUrl: process.env.BASE_MAINNET_RPC!,
        privateKey: process.env.AGENT_PK!,
        schemaUID: process.env.EAS_SCHEMA_UID_SIGNAL!,
        recipient: '0x0000000000000000000000000000000000000000',
        schemaString: SIGNAL_SCHEMA,
        data: [
            { name: 'signalId', value: sig.id, type: 'bytes32' },
            { name: 'marketId', value: sig.market_id, type: 'string' },
            { name: 'side', value: sig.side === 'YES' ? 0 : 1, type: 'uint8' },
            { name: 'entryBps', value: priceToBps(sig.entry_price), type: 'uint16' },
            { name: 'targetBps', value: priceToBps(sig.target_price), type: 'uint16' },
            { name: 'confidence', value: sig.confidence, type: 'uint8' },
            { name: 'expiresAt', value: sig.expires_at, type: 'uint32' },
        ],
    });
}

async function sendAlert(msg: string) {
    const url = process.env.TELEGRAM_WEBHOOK;
    if (!url) return;
    try { await fetch(url, { method: 'POST', body: JSON.stringify({ text: msg }) }); } catch {}
}

main().catch((e) => { console.error(e); process.exit(1); });
