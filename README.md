# kite-x402-subscription-hub

[![KiteAI Ecosystem](https://img.shields.io/badge/Ecosystem-KiteAI-blue.svg)](https://gokite.ai)
[![Protocol](https://img.shields.io/badge/Protocol-x402-purple.svg)](https://x402.org)
[![Network](https://img.shields.io/badge/Network-Kite_Testnet_(2368)-green.svg)](https://rpc-testnet.gokite.ai)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> Recurring Periodic Allowance Stream Orchestrator for Agent-to-Agent SaaS

---

## 🌟 Overview

**`kite-x402-subscription-hub`** is an open-source, production-grade protocol component designed for the **KiteAI** autonomous agent economy. Built directly on top of the **HTTP 402 (x402)** micro-settlement standard and Kite Chain (`eip155:2368`), this module provides seamless, cryptographic payment verification, state synchronization, and verifiable computation for decentralized AI agents.

### 🎯 Key Highlights
* **Native x402 Integration**: Out-of-the-box support for RFC-compliant HTTP 402 payment challenges and instantaneous signed receipt generation.
* **Autonomous Agent Readiness**: Designed for unattended AI worker swarms, orchestrators, and automated DeFi / DePIN pipelines.
* **Tamper-Resistant Verification**: Cryptographically anchored digests ensuring data integrity across high-concurrency RPC invocations.
* **Zero External Bloat**: Clean TypeScript architecture with minimal dependencies, optimized for edge nodes and serverless runtimes.

---

## 🏗️ Architecture

```
[ AI Agent Client / Consumer ]
            |
            | 1. HTTP Request (No Payment)
            v
[ X402SubscriptionHub Gateway ]
            |
            | 2. HTTP 402 Payment Required (WWW-Authenticate: x402 ...)
            v
[ Client signs x402 Receipt (Kite Chain) ]
            |
            | 3. Retry with X-Payment-Receipt: <signature>
            v
[ X402SubscriptionHub Verified Execution & State Anchor ]
```

---

## 📦 Installation

```bash
# Clone the repository
git clone https://github.com/staledesigne/kite-x402-subscription-hub.git
cd kite-x402-subscription-hub

# Install dependencies
npm install
```

---

## 🚀 Quick Start

```typescript
import { X402SubscriptionHub, X402PaymentHandler } from "@staledesigne/kite-x402-subscription-hub";

// 1. Configure the Agent
const config = {
  agentId: "agent-alpha-01",            // Identifies this agent in x402 challenges/receipts
  accountAddress: "0xYourKiteAddress...", // Settlement recipient for every stream period
  rpcEndpoint: "https://rpc-testnet.gokite.ai", // Kite Chain RPC used to anchor state digests
  settlementThreshold: 1000000n,        // Minimum accumulated value (in base units) before settling
  timeoutMs: 5000,                      // Upper bound on any single RPC round-trip
};

// 2. Initialize the Engine
//    Validates `config` and the private key, then prepares the settlement
//    state machine. Throws synchronously on invalid input.
const engine = new X402SubscriptionHub(config, process.env.AGENT_PRIVATE_KEY!);
engine.initialize();

// 3. Process an autonomous task
//    `processOperation` accepts a single operation descriptor:
//      - `action`:     logical operation name routed to the handler
//      - `parameters`: action-specific payload (serialized into the digest)
//    It returns a result whose `payloadDigest` is the tamper-evident digest
//    anchored on-chain for the operation; persist it if you need an audit trail.
const result = engine.processOperation({
  action: "agent_inference",
  parameters: { model: "deepseek-r1", context_window: 8192 }
});

console.log("Execution Digest:", result.payloadDigest);
```

> **Note on `settlementThreshold`:** operations accumulate against the stream
> balance until the threshold is crossed, at which point a settlement is
> anchored to Kite Chain. Lower values settle more frequently (higher RPC
> cost); higher values batch more work per settlement.

### ⚙️ Configuration Validation

`X402SubscriptionHub` validates its configuration at construction and initialization time so that misconfiguration fails fast instead of surfacing later during payment settlement. The following boundary checks are enforced:

| Field | Requirement | Rationale |
| --- | --- | --- |
| `agentId` | Non-empty string (trimmed) | Identifies the agent in x402 challenge and receipt payloads. |
| `accountAddress` | Non-empty, `0x`-prefixed address string | Used as the settlement recipient for every stream period. |
| `rpcEndpoint` | Non-empty `http(s)` URL | Prevents silent failures when anchoring state digests. |
| `settlementThreshold` | Positive `bigint` (`> 0n`) | A zero/negative threshold would settle on every operation. |
| `timeoutMs` | Positive finite number | Guards against unbounded RPC waits. |

The private key passed as the second constructor argument must be a non-empty string; if `process.env.AGENT_PRIVATE_KEY` is undefined, prefer an explicit check over the `!` non-null assertion shown above:

```typescript
const privateKey = process.env.AGENT_PRIVATE_KEY;
if (!privateKey) {
  throw new Error("AGENT_PRIVATE_KEY is required to initialize X402SubscriptionHub");
}
const engine = new X402SubscriptionHub(config, privateKey);
```

Invalid configuration throws a descriptive `Error` naming the offending field, so callers can surface actionable diagnostics to operators rather than failing mid-stream.

---

## 🧪 Testing

Run the included unit test suite:

```bash
npx ts-node test/engine.test.ts
```

All core state transitions and x402 payment handshakes are fully covered with deterministic assertions.

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details. Built with ❤️ for the KiteAI Autonomous Economy.
