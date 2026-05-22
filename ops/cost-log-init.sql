PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS attestations (
    signal_id TEXT PRIMARY KEY,
    attestation_uid TEXT,
    tx_hash TEXT,
    block_number INTEGER,
    gas_used INTEGER,
    gas_price_gwei REAL,
    eth_price_usd REAL,
    total_cost_usd REAL,
    timestamp INTEGER
);
