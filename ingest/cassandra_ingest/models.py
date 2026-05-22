"""Pydantic models matching @cassandra/core TypeScript types."""
from typing import Literal, Optional
from pydantic import BaseModel, Field

Side = Literal['YES', 'NO']

class WhaleSignature(BaseModel):
    wallet: str = Field(pattern=r'^0x[a-fA-F0-9]{40}$')
    realized_pnl_usd: float
    position_size_usd: float
    position_count_30d: int

class Signal(BaseModel):
    id: str = Field(pattern=r'^0x[a-fA-F0-9]{64}$')
    market_id: str
    question: str
    side: Side
    entry_price: float = Field(ge=0, le=1)
    target_price: float = Field(ge=0, le=1)
    confidence: int = Field(ge=0, le=100)
    reasoning: str
    whale_signature: Optional[WhaleSignature] = None
    expires_at: int
    hedged_on_base: bool = False

class RawFrame(BaseModel):
    """Normalized event pushed to Redis stream 'polymarket:raw'."""
    frame_type: str
    market_id: str
    asset_id: Optional[str] = None
    timestamp: int
    raw: dict
