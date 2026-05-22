# Surya

> Autonomous yield strategist on Base. Part of the Base Agent OS.

![status](https://img.shields.io/badge/status-live-brightgreen)
![license](https://img.shields.io/badge/license-MIT-blue)

## Endpoints

| Route | Method | Price | Description |
|-------|--------|-------|-------------|
| `/health` | GET | Free | Health check |
| `/openapi.json` | GET | Free | OpenAPI spec |
| `/api/strategies/preview` | POST | Free | Preview allocations |
| `/api/strategies/confirm` | POST | $10 | Confirm strategy |
| `/api/strategies/:id/delegate` | POST | Free | Delegate to Safe |
| `/api/strategies/:id/revoke` | POST | Free | Revoke strategy |
| `/api/strategies/:id` | GET | Free | Get strategy state |
| `/api/discover` | GET | $0.50 | Yield opportunities |
| `/api/discover/backtest` | GET | $2.00 | Yield + backtest |

## On-chain

- **SuryaRegistry** - [0xPLACEHOLDER](https://basescan.org/address/0xPLACEHOLDER#code) (pending deployment)

## Supported Venues

- Aerodrome Finance (DEX LP)
- Morpho Blue (Lending)
- Aave V3 (Lending)
- Pendle (Yield Trading)
- Beefy Finance (Auto-compounding)
- ExtraFi (Leveraged Farming)

## Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Discovery  │────▶│  Optimizer  │────▶│  Executor   │
│  6 venues   │     │  Allocation │     │  Rebalance  │
└─────────────┘     └─────────────┘     └─────────────┘
       │                   │                   │
       └───────────────────┴───────────────────┘
                           │
                    ┌──────┴──────┐
                    │   Registry  │
                    │  (on-chain) │
                    └─────────────┘
```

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
