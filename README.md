# Cassandra

> Polymarket → Base alpha pipeline: watches whale activity on Polymarket, classifies mispricings, and serves on-chain-anchored trading signals as paid x402 endpoints.

![license](https://img.shields.io/badge/license-MIT-blue)

## Overview

Cassandra is part of the Base Agent OS. It ingests Polymarket CLOB activity in real time, scores whale actions, classifies them into trade buckets, and emits trading signals. Each signal is anchored on-chain via an EAS attestation and recorded in a `CassandraRegistry` contract, producing a verifiable track record. Signals are exposed through a metered HTTP API where paid tiers are gated by the x402 payment protocol on Base mainnet.

The repository is a polyglot monorepo: Solidity contracts (Foundry), a TypeScript x402 API and on-chain workers, a Rust classification engine, a Python ingest layer, and a Next.js mini-app. It is pre-deployment; see [Status](#status).

## Features

- **Real-time ingest** — Python WebSocket consumer for the Polymarket CLOB v2 feed with shape-based frame classification (book / price-change / tick-size / last-trade) and auto-reconnect with backoff.
- **Whale classification engine** — Rust service that consumes whale actions off a Redis stream and classifies them into `extreme-fade`, `conviction`, or `noise` buckets, then builds candidate signals with a confidence score.
- **Quality gate** — signals are filtered through a sim/PnL gate before being emitted.
- **On-chain anchoring** — TypeScript worker submits an EAS attestation per signal and records it in the `CassandraRegistry` contract; includes a gas-balance guard and optional alert webhook.
- **Metered API** — Hono server exposing free reputation endpoints and paid signal endpoints gated by x402 on Base mainnet via the CDP facilitator.
- **Reputation registry** — Solidity contract tracking total/resolved signals, cumulative PnL, win/loss counts, and a basis-point reputation score.
- **Mini-app** — Next.js front end showing the live reputation dashboard and signal access.

## Tech stack

- **Contracts:** Solidity 0.8.24, Foundry (Forge), OpenZeppelin, EAS (Ethereum Attestation Service).
- **API & workers:** TypeScript, Hono, `x402-hono` + `@coinbase/x402`, ethers v6, Redis, Zod.
- **Engine:** Rust (Tokio, Redis streams, serde, clap, rusqlite, sha3).
- **Ingest:** Python 3.9+ (websockets, redis, pydantic, click, structlog, httpx).
- **Mini-app:** Next.js 14, React 18.
- **Tooling:** pnpm workspaces, EAS SDK.

## Architecture

| Path | Component | Role |
|---|---|---|
| `ingest/` | Python ingest (`cassandra_ingest`) | Consumes the Polymarket CLOB WebSocket; produces raw frames and whale actions to Redis. |
| `engine/` | Rust engine (`cassandra-engine`) | Reads whale actions from Redis, classifies into buckets, applies the quality gate, emits signals to `cassandra:signals`. |
| `server/` | TypeScript API + workers | Hono API (x402-gated signal routes, reputation routes); `attester` worker (EAS + registry record); `resolver` worker. |
| `contracts/` | Foundry project | `CassandraRegistry` signal/resolution registry and deploy script. |
| `packages/core` | Shared TS library | Signal/resolution types, registry ABI, EAS constants, helpers. |
| `packages/eas-attest` | Shared TS library | EAS attestation helper and schema-registration script. |
| `miniapp/` | Next.js app | Reputation dashboard and signal UI. |
| `ops/` | Operations | Deploy/seed scripts, deployment + market-mapping JSON, cost-log schema. |

Data flow: Polymarket WS → Redis (`polymarket:raw` / whale actions) → Rust engine → `cassandra:signals` → attester (EAS + registry) → `cassandra:signals:anchored` → API (`/api/signals/*`) and mini-app.

## Getting started

### Prerequisites

- Node.js 20+ and pnpm 9 (`packageManager: pnpm@9.0.0`).
- Rust 1.95.0 (pinned in `engine/rust-toolchain.toml`).
- Python 3.9+.
- Foundry (Forge) for contracts.
- A reachable Redis instance.

### Installation

```bash
# JS/TS workspace (server, packages, miniapp)
pnpm install

# Rust engine
cd engine && cargo build && cd ..

# Python ingest
cd ingest && pip install -e ".[dev]" && cd ..

# Solidity contracts
cd contracts && forge install && forge build && cd ..
```

### Configuration

Copy `.env.example` to `.env` and fill in the values. Variables read by the code:

| Variable | Purpose |
|---|---|
| `BASE_MAINNET_RPC` | Base mainnet RPC endpoint. |
| `BASESCAN_API_KEY` | Block-explorer API key for contract verification. |
| `DEPLOYER_PK` | Private key used to deploy contracts. |
| `AGENT_PK` | Agent private key for EAS attestations and registry writes. |
| `AGENT_WALLET` | Address that receives x402 payments. |
| `EAS_SCHEMA_UID_SIGNAL` | EAS schema UID for signal attestations. |
| `EAS_SCHEMA_UID_RESOLUTION` | EAS schema UID for resolution attestations. |
| `CDP_API_KEY_ID` | CDP key id for the x402 facilitator. |
| `CDP_API_KEY_SECRET` | CDP key secret for the x402 facilitator. |
| `POLYMARKET_CLOB_WS` | Polymarket CLOB WebSocket URL. |
| `POLYMARKET_DATA_API` | Polymarket data API base URL. |
| `REDIS_URL` | Redis connection string. |
| `CASSANDRA_REGISTRY_ADDR` | Deployed `CassandraRegistry` address. |
| `PORT_API` | API listen port (default `3030`). |
| `PORT_INGEST` | Ingest service port. |

The attester worker also reads an optional `TELEGRAM_WEBHOOK` for alerts. Never commit real secret values.

### Running

```bash
# API server (Hono, default :3030)
pnpm --filter @cassandra/server dev

# On-chain workers
pnpm --filter @cassandra/server attester
pnpm --filter @cassandra/server resolver

# Rust engine
cd engine && cargo run -- --redis-url redis://localhost:6379/0

# Python ingest (markets = comma-separated asset_ids)
python -m cassandra_ingest ws --markets <asset_id,asset_id>
python -m cassandra_ingest watcher

# Mini-app (Next.js, :3001)
pnpm --filter cassandra-mini-app dev
```

Workspace-wide scripts (`pnpm -r`) are available at the root: `pnpm build`, `pnpm typecheck`, `pnpm test`, `pnpm lint`.

## Usage

### API endpoints

| Route | Method | Price | Description |
|---|---|---|---|
| `/api/signals/latest` | GET | $0.50 | Latest active signal (60s delay on the cheap tier). |
| `/api/signals/stream` | GET | $5.00/h | SSE real-time signal stream. |
| `/api/signals/:id/deep` | GET | $10.00 | Deep signal info with attestation/tx details. |
| `/api/signals/:id/hedge` | POST | $20.00 | Pre-paid hedge voucher (execution not yet wired — see Status). |
| `/api/reputation/score` | GET | Free | On-chain reputation score. |
| `/api/reputation/breakdown` | GET | Free | Per-bucket breakdown (v1 stub). |
| `/health` | GET | Free | Health check. |
| `/openapi.json` | GET | Free | OpenAPI description. |

Paid routes are gated by x402 on Base mainnet; payment is settled through the CDP facilitator.

### Contracts

```bash
cd contracts
forge build
forge test
forge script script/Deploy.s.sol:Deploy --rpc-url $BASE_MAINNET_RPC --broadcast
```

`ops/deploy.sh` wraps the deploy + verify flow.

## Testing

- **Contracts:** `forge test` (`contracts/test/CassandraRegistry.t.sol`).
- **Engine:** `cargo test` (unit tests in `engine/src/classifier.rs`).
- **Ingest:** `pytest` (dev extra installs `pytest`/`pytest-asyncio`).
- **Server:** no test suite yet (`pnpm test` prints a placeholder).

## Status

Pre-deployment / building. The ingest, engine, attester, API, and contracts are implemented, but the `CassandraRegistry` is **not yet deployed** — `ops/deployments.json` and `CASSANDRA_REGISTRY_ADDR` hold placeholder zero addresses, and EAS schema UIDs must be registered (`packages/eas-attest` script) before anchoring works. Known not-yet-complete pieces:

- `/api/signals/:id/hedge` returns a `pending_v2` pre-paid voucher; hedge execution is not wired.
- `/api/reputation/breakdown` is a v1 stub returning zeroed buckets.
- The server has no automated tests.

Reputation scores return 0 until at least 10 signals have been resolved on-chain.

## License

MIT. See [LICENSE](LICENSE).
