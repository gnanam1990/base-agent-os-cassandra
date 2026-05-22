"""Wallet discovery and Phase 17 quality gating."""
from dataclasses import dataclass
from typing import Optional
import httpx
import structlog

log = structlog.get_logger()

POLYMARKET_DATA_API = 'https://data-api.polymarket.com'

GATE_MIN_REALIZED_PNL = 500.0       # USD
GATE_MAX_UNREALIZED_LOSS_RATIO = 0.5
GATE_MIN_POSITION_COUNT_30D = 5

@dataclass
class WhaleScore:
    wallet: str
    realized_pnl_usd: float
    unrealized_loss_ratio: float
    position_count_30d: int

async def fetch_wallet_history(wallet: str, client: httpx.AsyncClient) -> dict:
    r = await client.get(f'{POLYMARKET_DATA_API}/positions', params={'user': wallet, 'limit': 500}, timeout=15)
    r.raise_for_status()
    positions = r.json()
    r2 = await client.get(f'{POLYMARKET_DATA_API}/trades', params={'user': wallet, 'limit': 500}, timeout=15)
    r2.raise_for_status()
    trades = r2.json()
    return {'positions': positions, 'trades': trades}

def compute_metrics(history: dict) -> tuple:
    positions = history.get('positions', [])
    trades = history.get('trades', [])

    realized = sum(float(t.get('realizedPnl', 0)) for t in trades if t.get('closed'))

    open_pos = [p for p in positions if not p.get('closed')]
    total_notional = sum(float(p.get('size', 0)) * float(p.get('avgPrice', 0)) for p in open_pos)
    total_unrealized_loss = sum(min(float(p.get('unrealizedPnl', 0)), 0) for p in open_pos)
    unreal_loss_ratio = (-total_unrealized_loss / total_notional) if total_notional > 0 else 0.0

    # 30-day window
    import time
    cutoff = int(time.time()) - 30 * 86400
    count_30d = sum(1 for t in trades if int(t.get('timestamp', 0)) > cutoff)

    return realized, unreal_loss_ratio, count_30d

async def score_wallet(wallet: str, client: httpx.AsyncClient) -> Optional[WhaleScore]:
    try:
        history = await fetch_wallet_history(wallet, client)
    except Exception as e:
        log.warning('discovery.fetch_failed', wallet=wallet, err=str(e))
        return None

    realized, loss_ratio, count = compute_metrics(history)

    if realized < GATE_MIN_REALIZED_PNL:
        return None
    if loss_ratio > GATE_MAX_UNREALIZED_LOSS_RATIO:
        return None
    if count < GATE_MIN_POSITION_COUNT_30D:
        return None

    return WhaleScore(
        wallet=wallet,
        realized_pnl_usd=realized,
        unrealized_loss_ratio=loss_ratio,
        position_count_30d=count,
    )
