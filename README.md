# Surya

> An autonomous yield strategist on Base: it discovers DeFi yield opportunities, optimizes capital allocation, and (when enabled) rebalances on-chain — gated by x402 micropayments. Part of the Base Agent OS.

![license](https://img.shields.io/badge/license-MIT-blue)
![language](https://img.shields.io/badge/language-TypeScript-3178c6)

## Overview

Surya is a pnpm monorepo that pairs an HTTP API with on-chain accounting for
yield strategies on Base. The API discovers yield opportunities across several
DeFi venues, scores their risk, and produces a diversified allocation for a
given capital amount and risk tolerance. Paid endpoints are gated by the x402
payment protocol. A Solidity `SuryaRegistry` contract records strategies and
rebalance history on-chain, and an executor package contains the rebalancing
worker and venue adapters.

It is aimed at developers and agent operators who want a programmable,
pay-per-call yield discovery and optimization service backed by an on-chain
audit trail.

## Features

- **Yield discovery** across six venues (Aerodrome, Morpho, Aave, Pendle,
  Beefy, ExtraFi) via their public subgraphs/APIs, aggregated and sorted by APR.
- **Risk scoring and audit enrichment** — each opportunity is annotated with a
  risk score and an audit status (audit allowlist plus an optional external
  audit-service lookup).
- **Allocation optimizer** — greedy, risk-filtered allocation with a
  per-venue diversification cap, a per-pool TVL cap to limit slippage, and a
  blended-APR calculation (unit-tested).
- **x402-gated API** (Hono) with free and priced routes; the server fails
  closed if the receiving wallet or payment-facilitator credentials are not
  configured.
- **On-chain registry** (`SuryaRegistry.sol`) — strategy registration,
  revocation, agent-only rebalance recording with a daily rate limit, and
  rebalance history. Covered by a Foundry test suite.
- **EAS attestations** — a helper package for writing rebalance attestations
  via the Ethereum Attestation Service.

> Several API routes and the executor's deposit/withdraw paths are scaffolded
> (see [Status](#status)). Read that section before relying on the service.

## Tech stack

- **Language:** TypeScript (Node.js), Solidity
- **API:** Hono, `x402-hono` + `@coinbase/x402` (payment middleware/facilitator)
- **Chain libraries:** viem, ethers v6
- **Validation:** Zod
- **Contracts:** Foundry (forge), OpenZeppelin (`Ownable`)
- **Attestations:** `@ethereum-attestation-service/eas-sdk`
- **Tests:** Vitest (TypeScript), Forge (Solidity)
- **Tooling:** pnpm workspaces

## Architecture

This is a workspace of focused packages (see `pnpm-workspace.yaml`):

- `packages/core` — shared Zod schemas/types (`Strategy`, `YieldOpt`,
  `Allocation`), the `SuryaRegistry` ABI, EAS constants, and helpers.
- `discovery` — per-venue fetchers, risk scoring, and the external audit
  lookup; exposes `discoverAll()`.
- `optimizer` — the allocation algorithm (`optimize`) and `blendedAPR`.
- `executor` — the `RebalanceWorker` loop plus per-venue on-chain adapters.
- `packages/eas-attest` — EAS attestation helper and schema registration.
- `server` — the Hono HTTP API that ties discovery + optimizer together behind
  x402 payment gating.
- `contracts` — the Foundry project for `SuryaRegistry.sol` (tests, deploy
  script, gas snapshot).

The data flow: **discovery → optimizer → executor**, with the **registry**
providing the on-chain record of strategies and rebalances.

## Getting started

### Prerequisites

- Node.js 20+
- pnpm 9 (`packageManager` is pinned to `pnpm@9.0.0`)
- [Foundry](https://book.getfoundry.sh/) (for the contracts package)

### Installation

```bash
pnpm install
```

### Configuration

Copy `.env.example` to `.env` and fill in the values the code reads. NAMES and
purposes below; never commit real secrets.

| Variable | Purpose |
| --- | --- |
| `BASE_MAINNET_RPC` | Base mainnet RPC endpoint (contracts, executor). |
| `BASESCAN_API_KEY` | BaseScan key for contract verification. |
| `DEPLOYER_PK` | Deployer private key for the contract deploy/seed scripts. |
| `AGENT_PK` | Agent private key used to sign rebalance/attestation txs. |
| `AGENT_WALLET` | Address that receives x402 payments and is the registry agent. |
| `CDP_API_KEY_ID` | Coinbase Developer Platform key ID for the x402 facilitator. |
| `CDP_API_KEY_SECRET` | Coinbase Developer Platform key secret for the x402 facilitator. |
| `SURYA_REGISTRY_ADDR` | Deployed `SuryaRegistry` address. |
| `REDIS_URL` | Redis connection string (executor). |
| `PORT_API` | Port for the API server (defaults to 3000). |
| `EAS_SCHEMA_UID_REBALANCE` | EAS schema UID for rebalance attestations. |
| `KRATOS_URL` | Base URL for the external audit lookup service. |
| `PIMLICO_API_KEY` | Bundler / account-abstraction key. |
| `SAFE_FACTORY_ADDR` | Safe factory address. |
| `ENTRYPOINT_ADDR` | ERC-4337 EntryPoint address. |
| `PAYMASTER_URL` | Paymaster endpoint. |
| `DEFILLAMA_BASE` | DefiLlama base URL for discovery. |
| `AERODROME_SUBGRAPH` | Aerodrome subgraph URL. |
| `MORPHO_API` | Morpho API URL. |
| `BEEFY_API` | Beefy API URL. |
| `ARGUS_API_URL` | Argus service URL. |

The server **refuses to start** unless `AGENT_WALLET` is a valid `0x` address
and both `CDP_API_KEY_ID` and `CDP_API_KEY_SECRET` are set, so paid routes are
never exposed without payment verification.

### Running

```bash
# Build / typecheck / test / lint across all packages
pnpm build
pnpm typecheck
pnpm test
pnpm lint

# API server (from the server package)
pnpm --filter @surya/server dev      # tsx watch
pnpm --filter @surya/server start    # node dist/index.js (after build)

# Executor (from the executor package)
pnpm --filter @surya/executor start
```

For the contracts (inside `contracts/`):

```bash
forge build
forge test
forge script script/Deploy.s.sol:Deploy --rpc-url base --broadcast
```

## Usage

The API exposes the following routes (prices are charged via x402):

| Route | Method | Price | Description |
| --- | --- | --- | --- |
| `/health` | GET | Free | Health check. |
| `/openapi.json` | GET | Free | OpenAPI spec. |
| `/api/strategies/preview` | POST | Free | Preview allocations for a strategy. |
| `/api/strategies/confirm` | POST | $10.00 | Confirm/register a strategy. |
| `/api/strategies/:id/delegate` | POST | Free | Produce a delegation UserOp. |
| `/api/strategies/:id/revoke` | POST | Free | Revoke a strategy. |
| `/api/strategies/:id` | GET | Free | Get strategy state. |
| `/api/discover` | GET | $0.50 | Discover yield opportunities. |
| `/api/discover/backtest` | GET | $2.00 | Discover opportunities (backtest variant). |

Example — preview an allocation (free):

```bash
curl -s -X POST http://localhost:3000/api/strategies/preview \
  -H 'content-type: application/json' \
  -d '{
    "strategy_id": "0x1111111111111111111111111111111111111111111111111111111111111111",
    "user": "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "total_capital_usd": 10000,
    "assets": [{ "token": "USDC", "amount": "10000" }],
    "risk_tolerance": 50,
    "target_apr_bps": 500,
    "max_venues": 3,
    "auto_rebalance": true,
    "rebalance_threshold_bps": 100
  }'
```

Programmatic use of the optimizer:

```ts
import { optimize, blendedAPR } from '@surya/optimizer';
import { discoverAll } from '@surya/discovery';

const opts = await discoverAll({ max_risk_score: 50 });
const allocations = optimize(strategy, opts);
const apr = blendedAPR(allocations);
```

## Testing

- **Optimizer (Vitest):** `pnpm --filter @surya/optimizer test` — covers the
  allocation algorithm (risk filtering, diversification cap, `max_venues`,
  capital bounds, minimum allocation) and `blendedAPR`.
- **Contracts (Forge):** from `contracts/`, run `forge test` — the
  `SuryaRegistry` suite covers registration, revocation, agent-only rebalance
  recording, the daily rate limit, and view functions. A gas snapshot is
  checked in at `contracts/.gas-snapshot`.

`pnpm test` runs tests recursively across packages that define a `test` script.

## Project structure

```
.
├── server/             # Hono HTTP API + x402 gating
├── discovery/          # venue fetchers, risk scoring, audit lookup
├── optimizer/          # allocation algorithm + blended APR (tested)
├── executor/           # rebalance worker + venue adapters
├── packages/
│   ├── core/           # shared schemas, types, registry ABI, helpers
│   └── eas-attest/     # EAS attestation helper
├── contracts/          # Foundry: SuryaRegistry.sol, tests, deploy script
├── ops/                # deployment metadata + seed script
├── pnpm-workspace.yaml
└── package.json
```

## Status

Early-stage / preview. Core building blocks are real and tested; parts of the
service layer are scaffolded:

- **Real:** the optimizer and its tests; the `SuryaRegistry` contract and its
  Foundry test suite; the discovery venue fetchers (live subgraph/API calls);
  risk scoring and audit enrichment; x402 payment gating with fail-closed
  startup checks; the EAS attestation helper; the Aerodrome executor adapter
  (real router calls).
- **Scaffolded / not yet wired:** `POST /api/strategies/confirm` returns a
  generated id without writing to the registry; `delegate`, `revoke`, and
  `GET /api/strategies/:id` return placeholder responses; the executor's
  deposit/withdraw steps are logged rather than executed; the backtest endpoint
  returns a note rather than backtest results.
- **Not deployed:** `ops/deployments.json` contains `0xPLACEHOLDER` addresses —
  the registry and EAS schema have not been deployed. Treat any on-chain
  addresses as unset until populated after a real deployment.

## License

MIT. See [LICENSE](LICENSE).
