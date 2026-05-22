"""Watches polymarket:raw stream, scores wallets, emits cassandra:whale-actions."""
import asyncio
import json
import os
import time
from typing import Any
import httpx
import structlog
from cachetools import TTLCache
from .bus import Bus
from .discovery import score_wallet, WhaleScore
from .store import Store

log = structlog.get_logger()

CACHE = TTLCache(maxsize=10000, ttl=3600)  # 1 hour
CONCURRENCY = 10

async def consume(bus: Bus, store: Store, stream: str = 'polymarket:raw', group: str = 'cassandra-watcher'):
    assert bus._client
    client = httpx.AsyncClient()
    try:
        await bus._client.xgroup_create(stream, group, id='0', mkstream=True)
    except Exception:
        pass  # already exists

    sem = asyncio.Semaphore(CONCURRENCY)

    async def handle_wallet(wallet: str, frame: dict):
        async with sem:
            if wallet in CACHE:
                score = CACHE[wallet]
            else:
                cached = store.get(wallet)
                if cached and (time.time() - (cached['last_scored_at'] or 0) < 3600):
                    score = None  # cached miss within TTL
                    if cached['gate_passed']:
                        score = WhaleScore(
                            wallet=wallet,
                            realized_pnl_usd=cached['realized_pnl_usd'],
                            unrealized_loss_ratio=cached['unrealized_loss_ratio'],
                            position_count_30d=cached['position_count_30d'],
                        )
                else:
                    score = await score_wallet(wallet, client)
                    gate_pass = score is not None
                    if score:
                        store.put(wallet, score.realized_pnl_usd, score.unrealized_loss_ratio, score.position_count_30d, True, {})
                    else:
                        store.put(wallet, 0.0, 0.0, 0, False, {})
                CACHE[wallet] = score
            if score:
                await bus.produce('cassandra:whale-actions', {
                    'wallet': wallet,
                    'market_id': frame.get('market_id', ''),
                    'asset_id': frame.get('asset_id', ''),
                    'frame_type': frame.get('frame_type', ''),
                    'timestamp': int(time.time()),
                    'whale_score': {
                        'wallet': score.wallet,
                        'realized_pnl_usd': score.realized_pnl_usd,
                        'unrealized_loss_ratio': score.unrealized_loss_ratio,
                        'position_count_30d': score.position_count_30d,
                    },
                    'raw': frame.get('raw', {}),
                })

    consumer_name = f'consumer-{os.getpid()}'
    while True:
        try:
            resp = await bus._client.xreadgroup(group, consumer_name, {stream: '>'}, count=20, block=5000)
        except Exception as e:
            log.error('watcher.read_error', err=str(e))
            await asyncio.sleep(2)
            continue
        if not resp:
            continue
        for _, entries in resp:
            for entry_id, fields in entries:
                try:
                    frame_type = fields.get('frame_type', '')
                    raw_str = fields.get('raw', '{}')
                    raw = json.loads(raw_str) if isinstance(raw_str, str) else raw_str
                    # Extract wallets from frame raw payload (varies by frame_type)
                    wallets = _extract_wallets(frame_type, raw)
                    frame = {**fields, 'raw': raw}
                    for w in wallets:
                        asyncio.create_task(handle_wallet(w, frame))
                except Exception as e:
                    log.warning('watcher.entry_error', err=str(e), entry=entry_id)
                finally:
                    await bus._client.xack(stream, group, entry_id)

def _extract_wallets(frame_type: str, raw: dict) -> list:
    wallets: list = []
    if frame_type == 'last_trade_price':
        if 'maker' in raw: wallets.append(raw['maker'])
        if 'taker' in raw: wallets.append(raw['taker'])
    elif frame_type == 'book':
        for side in ('bids', 'asks'):
            for level in raw.get(side, [])[:3]:
                if isinstance(level, dict) and level.get('owner'):
                    wallets.append(level['owner'])
    return [w for w in wallets if isinstance(w, str) and w.startswith('0x') and len(w) == 42]
