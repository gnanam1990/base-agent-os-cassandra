"""Polymarket CLOB V2 WebSocket consumer with shape-based frame detection."""
import asyncio
import json
import os
import time
from typing import Any
import websockets
import structlog
from .bus import Bus

log = structlog.get_logger()

DEFAULT_WS = os.environ.get('POLYMARKET_CLOB_WS', 'wss://ws-subscriptions-clob.polymarket.com/ws/market')
HEARTBEAT_TIMEOUT = 30  # seconds without a message -> reconnect

def classify_frame(msg: dict[str, Any]) -> str:
    """Shape-based frame classification (not by discriminator field)."""
    if 'bids' in msg and 'asks' in msg:
        return 'book'
    if 'price_changes' in msg or 'changes' in msg:
        return 'price_change'
    if 'tick_size' in msg:
        return 'tick_size_change'
    if 'last_trade_price' in msg or ('event_type' in msg and msg.get('event_type') == 'last_trade_price'):
        return 'last_trade_price'
    return 'unknown'

class PolymarketWS:
    def __init__(self, asset_ids: list[str], bus: Bus, ws_url: str = DEFAULT_WS):
        self.asset_ids = list(asset_ids)
        self.bus = bus
        self.ws_url = ws_url
        self._stop = False

    async def run(self):
        backoff = 1.0
        while not self._stop:
            try:
                async with websockets.connect(self.ws_url, ping_interval=20, ping_timeout=10) as ws:
                    sub = {'assets_ids': self.asset_ids, 'type': 'market'}
                    await ws.send(json.dumps(sub))
                    log.info('ws.subscribed', count=len(self.asset_ids))
                    backoff = 1.0
                    last_msg = time.time()
                    async for raw in ws:
                        last_msg = time.time()
                        try:
                            msg = json.loads(raw)
                        except json.JSONDecodeError:
                            continue
                        if isinstance(msg, list):
                            for m in msg:
                                await self._handle(m)
                        elif isinstance(msg, dict):
                            await self._handle(msg)
                        if time.time() - last_msg > HEARTBEAT_TIMEOUT:
                            log.warning('ws.heartbeat_timeout')
                            break
            except Exception as e:
                log.error('ws.error', err=str(e))
            if self._stop:
                return
            await asyncio.sleep(backoff)
            backoff = min(backoff * 2, 30)

    async def _handle(self, msg: dict[str, Any]):
        ftype = classify_frame(msg)
        if ftype == 'unknown':
            return
        market_id = msg.get('market', msg.get('market_id', 'unknown'))
        asset_id = msg.get('asset_id')
        await self.bus.produce('polymarket:raw', {
            'frame_type': ftype,
            'market_id': market_id,
            'asset_id': asset_id or '',
            'timestamp': int(time.time()),
            'raw': msg,
        })

    def stop(self):
        self._stop = True
