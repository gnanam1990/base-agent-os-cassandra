# Cassandra

> Polymarket->Base alpha pipeline. Part of the Base Agent OS.

![status](https://img.shields.io/badge/status-building-yellow)
![license](https://img.shields.io/badge/license-MIT-blue)

## What it does

Cassandra watches Polymarket whale activity in real time, classifies mispricings using
quality-gated PnL signals, and emits paid trading signals via x402 on Base mainnet.
Every signal is anchored on-chain via EAS attestation, giving Cassandra a verifiable
track record.

## Endpoints

| Route | Method | Price | Description |
|---|---|---|---|
| `/api/signals/latest` | GET | $0.50 | Latest active signal (60s delay) |
| `/api/signals/stream` | GET | $5.00/h | SSE real-time signal stream |
| `/api/signals/:id/deep` | GET | $10.00 | Deep signal info with attestation |
| `/api/signals/:id/hedge` | POST | $20.00 | Hedge execution voucher |
| `/api/reputation/score` | GET | Free | On-chain reputation score |
| `/api/reputation/breakdown` | GET | Free | Signal breakdown by bucket |
| `/health` | GET | Free | Health check |

## On-chain

- **CassandraRegistry** - Pending deployment (see ops/deployments.json)

## Part of the Base Agent OS

This agent is one of ten in the Base Agents portfolio:

- [Cassandra](https://github.com/gnanam1990/cassandra) - Polymarket->Base alpha pipeline
- [Hephaestus](https://github.com/gnanam1990/hephaestus) - Autonomous contract forge
- [Kratos](https://github.com/gnanam1990/kratos) - Adversarial stress-tester
- [Argus](https://github.com/gnanam1990/argus) - Onchain sentinel
- [Veritas](https://github.com/gnanam1990/veritas) - Farcaster fact-checker
- [Janus](https://github.com/gnanam1990/janus) - Cross-chain identity bridge
- [Oracle](https://github.com/gnanam1990/oracle) - Prediction-market-as-a-service
- [Surya](https://github.com/gnanam1990/surya) - Yield strategist
- [Mercurius](https://github.com/gnanam1990/mercurius) - Agent-to-agent broker
- [Ananta](https://github.com/gnanam1990/ananta) - Indian market localization

## License

MIT (c) 2026 Gnanam (kRATOS)
