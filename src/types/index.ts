/**
 * Core Type Definitions for kite-x402-subscription-hub
 * Compatible with KiteAI x402 Protocol Specifications (eip155:2368)
 */

/**
 * Payment requirement issued by a payee agent for a single x402 charge.
 *
 * Consumers must satisfy every field before broadcasting a payment; the
 * `nonce`/`expiry` pair makes each requirement single-use and time-bounded.
 */
export interface X402PaymentRequirement {
  /** Payment scheme identifier; always `"x402"` for this protocol. */
  scheme: "x402";
  /** Target Kite network the payment must settle on. */
  network: "kite-testnet" | "kite-mainnet";
  /** EIP-155 chain id; `2368` for Kite Testnet. */
  chainId: number; // 2368 for Kite Testnet
  /** Receiving agent address (0x-prefixed). */
  payee: string;
  /** Amount owed in the smallest unit of `tokenAddress` (e.g. wei). */
  amount: bigint;
  /** ERC-20 token contract address used for settlement. */
  tokenAddress: string;
  /** Unique, single-use value preventing payment replay. */
  nonce: string;
  /** Unix timestamp (seconds) after which the requirement is invalid. */
  expiry: number;
}

/**
 * Signed proof of an x402 payment, produced by the payer and verified by the
 * payee before the corresponding service is released.
 */
export interface X402Receipt {
  /** Unique identifier for this receipt. */
  receiptId: string;
  /** Address of the agent that sent the payment. */
  payer: string;
  /** Address of the agent that received the payment. */
  payee: string;
  /** Settled amount in the smallest unit of the payment token. */
  amount: bigint;
  /** Payer signature over the canonical receipt payload. */
  signature: string;
  /** Unix timestamp (milliseconds) when the receipt was created. */
  timestamp: number;
  /** Block number the payment was included in, once confirmed on-chain. */
  blockNumber?: number;
}

/**
 * Runtime configuration for a single agent participating in the hub.
 */
export interface AgentConfig {
  /** Stable identifier for the agent within the hub. */
  agentId: string;
  /** On-chain account address used to sign and settle payments. */
  accountAddress: string;
  /** JSON-RPC endpoint for the configured Kite network. */
  rpcEndpoint: string;
  /** Minimum accumulated amount (in token base units) required before settling. */
  settlementThreshold: bigint;
  /** Maximum time (milliseconds) to wait for RPC/verification operations. */
  timeoutMs: number;
}

/**
 * Audit record for a single stream execution attempt.
 *
 * Records start as `PENDING` and transition to `VERIFIED` (with a receipt) or
 * `FAILED`; `payloadDigest` binds the record to the exact request payload.
 */
export interface ExecutionRecord {
  /** Unique identifier for this execution. */
  id: string;
  /** Current lifecycle state of the execution. */
  status: "PENDING" | "VERIFIED" | "FAILED";
  /** Unix timestamp (milliseconds) when the execution was recorded. */
  timestamp: number;
  /** Digest (e.g. keccak256) of the request payload, used for integrity checks. */
  payloadDigest: string;
  /** Payment receipt, present once the execution has been verified. */
  receipt?: X402Receipt;
}

/**
 * Narrows an unknown value to a plain object record so runtime guards can
 * safely read candidate fields without repeating the null/typeof check.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Returns true when `value` satisfies the `X402PaymentRequirement` shape.
 *
 * Used to validate untrusted payloads received from payee agents before a
 * payment is broadcast; does not check expiry or nonce freshness.
 */
export function isX402PaymentRequirement(
  value: unknown
): value is X402PaymentRequirement {
  if (!isRecord(value)) {
    return false;
  }
  const candidate = value;
  return (
    candidate.scheme === "x402" &&
    (candidate.network === "kite-testnet" ||
      candidate.network === "kite-mainnet") &&
    typeof candidate.chainId === "number" &&
    typeof candidate.payee === "string" &&
    typeof candidate.amount === "bigint" &&
    typeof candidate.tokenAddress === "string" &&
    typeof candidate.nonce === "string" &&
    typeof candidate.expiry === "number"
  );
}

/**
 * Returns true when `value` satisfies the `X402Receipt` shape.
 *
 * Used to validate receipts returned by a payee before releasing a service.
 */
export function isX402Receipt(value: unknown): value is X402Receipt {
  if (!isRecord(value)) {
    return false;
  }
  const candidate = value;
  return (
    typeof candidate.receiptId === "string" &&
    typeof candidate.payer === "string" &&
    typeof candidate.payee === "string" &&
    typeof candidate.amount === "bigint" &&
    typeof candidate.signature === "string" &&
    typeof candidate.timestamp === "number" &&
    (candidate.blockNumber === undefined ||
      typeof candidate.blockNumber === "number")
  );
}

/**
 * Returns true when a payment requirement's `expiry` (seconds) is still in the
 * future relative to `nowSeconds` (defaults to the current time).
 */
export function isValidExpiry(
  requirement: Pick<X402PaymentRequirement, "expiry">,
  nowSeconds: number = Math.floor(Date.now() / 1000)
): boolean {
  return requirement.expiry > nowSeconds;
}
