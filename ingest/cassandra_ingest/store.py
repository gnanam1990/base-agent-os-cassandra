"""SQLite cache for whale scoring (WAL mode for concurrent reads)."""
import sqlite3
import json
import time
from typing import Optional
from pathlib import Path

DB_PATH = Path(__file__).parent.parent / 'cassandra-ingest.db'

SCHEMA = '''
CREATE TABLE IF NOT EXISTS whales (
    address TEXT PRIMARY KEY,
    realized_pnl_usd REAL,
    unrealized_loss_ratio REAL,
    position_count_30d INTEGER,
    last_scored_at INTEGER,
    gate_passed INTEGER,
    raw_history_json TEXT
);
CREATE INDEX IF NOT EXISTS idx_whales_gate ON whales(gate_passed);
CREATE INDEX IF NOT EXISTS idx_whales_scored_at ON whales(last_scored_at);
'''

class Store:
    def __init__(self, path: Path = DB_PATH):
        self.path = path
        self.conn = sqlite3.connect(str(path))
        self.conn.execute('PRAGMA journal_mode=WAL')
        self.conn.executescript(SCHEMA)
        self.conn.commit()

    def get(self, addr: str) -> Optional[dict]:
        row = self.conn.execute(
            'SELECT realized_pnl_usd, unrealized_loss_ratio, position_count_30d, last_scored_at, gate_passed FROM whales WHERE address = ?',
            (addr,)
        ).fetchone()
        if not row:
            return None
        return {
            'realized_pnl_usd': row[0],
            'unrealized_loss_ratio': row[1],
            'position_count_30d': row[2],
            'last_scored_at': row[3],
            'gate_passed': bool(row[4]),
        }

    def put(self, addr: str, realized: float, unreal_loss: float, count: int, gate_passed: bool, raw: dict):
        self.conn.execute(
            'INSERT OR REPLACE INTO whales VALUES (?, ?, ?, ?, ?, ?, ?)',
            (addr, realized, unreal_loss, count, int(time.time()), int(gate_passed), json.dumps(raw))
        )
        self.conn.commit()
