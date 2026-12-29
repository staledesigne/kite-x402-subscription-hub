import crypto from "crypto";
import { AgentConfig, ExecutionRecord, X402Receipt } from "../types";
import { X402PaymentHandler } from "../x402/client";

/**
 * X402SubscriptionHub
 * Recurring Periodic Allowance Stream Orchestrator for Agent-to-Agent SaaS
 *
 * Tracks operation execution records and their x402 payment receipts on the
 * Kite Network (chainId: 2368). Each operation is assigned a unique ID and a
 * SHA-256 digest of its payload so that receipts can be verified against the
 * original request later.
 */
export class X402SubscriptionHub {
  private readonly config: AgentConfig;
  private readonly records: Map<string, ExecutionRecord> = new Map();
  private readonly paymentHandler: X402PaymentHandler;

  /**
   * Create a new hub instance for the given agent configuration.
   *
   * @param config - Agent configuration including `agentId` and `accountAddress`.
   * @param privateKey - Private key used by the x402 payment handler to sign requests.
   */
  constructor(config: AgentConfig, privateKey: string) {
    this.config = config;
    this.paymentHandler = new X402PaymentHandler(privateKey, config.accountAddress);
  }

  /**
   * Log that the hub is ready to process operations for the configured agent.
   *
   * This is a lightweight readiness signal; it does not perform network I/O.
   */
  public initialize(): void {
    console.log(`[X402SubscriptionHub] Initialized for agent ${this.config.agentId} on Kite Network (chainId: 2368)`);
  }

  /**
   * Record an operation and, when supplied, attach its x402 receipt.
   *
   * The record status is `VERIFIED` when a receipt is provided and `PENDING`
   * otherwise. The payload is hashed with SHA-256 so the stored digest can be
   * compared against a receipt at verification time.
   *
   * @param payload - Arbitrary operation payload to be digested and stored.
   * @param receipt - Optional x402 receipt proving payment for this operation.
   * @returns The newly created execution record, already persisted in the hub.
   */
  public processOperation(payload: Record<string, unknown>, receipt?: X402Receipt): ExecutionRecord {
    const id = `op_${crypto.randomBytes(8).toString("hex")}`;
    const digest = this.computePayloadDigest(payload);

    const record: ExecutionRecord = {
      id,
      status: receipt ? "VERIFIED" : "PENDING",
      timestamp: Date.now(),
      payloadDigest: digest,
      receipt,
    };

    this.records.set(id, record);
    return record;
  }

  /**
   * Look up a previously recorded operation by its ID.
   *
   * @param id - Operation ID returned by {@link processOperation}.
   * @returns The matching execution record, or `undefined` if no such record exists.
   */
  public getRecord(id: string): ExecutionRecord | undefined {
    return this.records.get(id);
  }

  /**
   * Summarize the hub's current record counts.
   *
   * @returns An object with the total number of stored records and how many of
   * them have a `VERIFIED` status.
   */
  public getStats(): { totalRecords: number; verifiedCount: number } {
    let verified = 0;
    for (const rec of this.records.values()) {
      if (this.isVerified(rec)) verified++;
    }
    return { totalRecords: this.records.size, verifiedCount: verified };
  }

  /**
   * Determine whether an execution record has a `VERIFIED` status.
   *
   * @param record - Execution record to inspect.
   * @returns `true` when the record's status is `VERIFIED`, otherwise `false`.
   */
  private isVerified(record: ExecutionRecord): boolean {
    return record.status === "VERIFIED";
  }

  /**
   * Compute a stable SHA-256 hex digest of the JSON-serialized payload.
   *
   * @param payload - Operation payload to hash.
   * @returns Lowercase hex-encoded SHA-256 digest of the serialized payload.
   */
  private computePayloadDigest(payload: Record<string, unknown>): string {
    const payloadStr = JSON.stringify(payload);
    return crypto.createHash("sha256").update(payloadStr).digest("hex");
  }
}
