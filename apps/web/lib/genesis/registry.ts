import { runGenesisBacktest } from "./backtest"
import { buildInitialFixtures } from "./fixtures"
import {
  GENESIS_MODEL_VERSION,
  clamp,
  computeEvidenceHash,
  computeGenesisSnapshot,
} from "./math"
import { compressWithScaleDown, parseMilestoneQuestion } from "./parser"
import type {
  BacktestReport,
  Evidence,
  GenesisMarketRecord,
  GenesisSnapshot,
  LedgerEntry,
  MarketCategory,
} from "./types"

export interface OrderResult {
  ok: boolean
  idempotentReplay: boolean
  error?: string
  idempotencyKey: string
  ledgerEntriesCreated: LedgerEntry[]
  balanceAfterUsd: number
  market?: GenesisMarketRecord
}

/**
 * Process-wide singleton Genesis Registry & Append-Only Idempotent Ledger.
 * Uses globalThis so Next.js dev HMR preserves state cleanly across API routes.
 */
class GenesisRegistry {
  private markets = new Map<string, GenesisMarketRecord>()
  private ledger: LedgerEntry[] = []
  private processedKeys = new Map<string, OrderResult>()
  private balanceUsd = 100_000
  private seq = 0

  constructor() {
    this.seed()
  }

  private seed() {
    this.markets.clear()
    this.ledger = []
    this.processedKeys.clear()
    this.balanceUsd = 100_000
    this.seq = 0

    for (const rec of buildInitialFixtures()) {
      this.markets.set(rec.contract.id, rec)
    }

    this.appendLedger({
      idempotencyKey: "seed-initial-deposit",
      type: "deposit",
      amountUsd: 100_000,
      note: "Initial simulated $100,000.00 paper desk funding",
    })
  }

  private appendLedger(params: {
    idempotencyKey: string
    type: LedgerEntry["type"]
    milestoneId?: string
    side?: "Yes" | "No"
    priceCents?: number
    contracts?: number
    amountUsd: number
    note: string
  }): LedgerEntry {
    this.seq += 1
    const entry: LedgerEntry = {
      id: `led-${this.seq}`,
      seq: this.seq,
      timestamp: new Date().toISOString(),
      idempotencyKey: params.idempotencyKey,
      type: params.type,
      milestoneId: params.milestoneId,
      side: params.side,
      priceCents: params.priceCents,
      contracts: params.contracts,
      amountUsd: Number(params.amountUsd.toFixed(2)),
      balanceAfterUsd: Number(this.balanceUsd.toFixed(2)),
      note: params.note,
    }
    this.ledger.unshift(entry)
    return entry
  }

  listMarkets(): GenesisMarketRecord[] {
    return Array.from(this.markets.values())
  }

  getMarket(id: string): GenesisMarketRecord | undefined {
    return this.markets.get(id)
  }

  getLedger(): LedgerEntry[] {
    return this.ledger
  }

  getBalance(): number {
    return Number(this.balanceUsd.toFixed(2))
  }

  getBacktest(): BacktestReport {
    return runGenesisBacktest(true)
  }

  async parseAndCreateMilestone(params: {
    question: string
    subjectName?: string
    category?: MarketCategory
    scaleDownApiKey?: string
    initialEvidenceLabel?: string
    initialNormalizedValue?: number
  }) {
    const compressed = await compressWithScaleDown({
      text: params.question,
      prompt: "Extract binary career milestone entity, metric, threshold, and UTC deadline.",
      apiKey: params.scaleDownApiKey,
    })

    const parsed = parseMilestoneQuestion({
      question: params.question,
      subjectName: params.subjectName,
      category: params.category,
    })

    const existing = this.markets.get(parsed.contract.id)
    if (existing) {
      return {
        record: existing,
        warnings: parsed.warnings,
        scaledownCompression: compressed,
      }
    }

    const evidence: Evidence[] = []
    if (params.initialEvidenceLabel?.trim()) {
      const evBase = {
        id: `ev-init-${Date.now()}`,
        milestoneId: parsed.contract.id,
        observedAt: "2026-12-03",
        sourceType: "issuer" as const,
        featureKey: "custom_evidence_signal",
        label: params.initialEvidenceLabel.trim(),
        rawValue: { note: params.initialEvidenceLabel.trim() },
        normalizedValue: clamp(params.initialNormalizedValue ?? 0.5, -2, 2),
        confidence: 0.85,
        sourceIndependence: 0.85,
      }
      evidence.push({
        ...evBase,
        provenanceHash: computeEvidenceHash(evBase),
      })
    }

    const v1 = computeGenesisSnapshot({
      contract: parsed.contract,
      evidence,
      version: 1,
      triggerReason: "Initial contract parse & genesis",
      referenceDate: "2026-12-03",
    })

    const record: GenesisMarketRecord = {
      contract: parsed.contract,
      evidence,
      snapshots: [v1],
      spot: {
        lastTradeCents: null,
        tradeCount: 0,
        totalVolumeUsd: 0,
        mmInventoryContracts: 0,
        inventorySkewCents: 0,
      },
      presetEvents: [],
    }

    this.markets.set(parsed.contract.id, record)

    return {
      record,
      warnings: parsed.warnings,
      scaledownCompression: compressed,
    }
  }

  addEvidenceAndRecompute(
    milestoneId: string,
    payload: Omit<Evidence, "id" | "milestoneId" | "provenanceHash"> & {
      triggerReason?: string
    }
  ): { record: GenesisMarketRecord; snapshot: GenesisSnapshot; evidence: Evidence } | null {
    const record = this.markets.get(milestoneId)
    if (!record) return null

    const evBase: Omit<Evidence, "provenanceHash"> = {
      id: `ev-${record.evidence.length + 1}-${Date.now().toString(36)}`,
      milestoneId,
      observedAt: payload.observedAt || "2027-02-10",
      sourceUrl: payload.sourceUrl,
      sourceType: payload.sourceType,
      featureKey: payload.featureKey,
      label: payload.label,
      rawValue: payload.rawValue,
      normalizedValue: clamp(payload.normalizedValue, -2, 2),
      confidence: clamp(payload.confidence, 0.1, 1.0),
      sourceIndependence: clamp(payload.sourceIndependence ?? 0.9, 0.5, 1.0),
    }

    const evidence: Evidence = {
      ...evBase,
      provenanceHash: computeEvidenceHash(evBase),
    }

    record.evidence = [...record.evidence, evidence]

    // Append immutable snapshot v(n+1) — NEVER overwrites v1..vn and NEVER changes spot.lastTradeCents!
    const nextVersion = record.snapshots.length + 1
    const snapshot = computeGenesisSnapshot({
      contract: record.contract,
      evidence: record.evidence,
      version: nextVersion,
      triggerReason: payload.triggerReason ?? `New evidence: ${evidence.label}`,
      referenceDate: evidence.observedAt,
      inventoryContracts: record.spot.mmInventoryContracts,
    })

    record.snapshots = [...record.snapshots, snapshot]
    return { record, snapshot, evidence }
  }

  recomputeSnapshot(
    milestoneId: string,
    opts?: { referenceDate?: string; triggerReason?: string }
  ): { record: GenesisMarketRecord; snapshot: GenesisSnapshot } | null {
    const record = this.markets.get(milestoneId)
    if (!record) return null

    const nextVersion = record.snapshots.length + 1
    const snapshot = computeGenesisSnapshot({
      contract: record.contract,
      evidence: record.evidence,
      version: nextVersion,
      triggerReason: opts?.triggerReason ?? "Operator recompute",
      referenceDate: opts?.referenceDate,
      inventoryContracts: record.spot.mmInventoryContracts,
    })

    record.snapshots = [...record.snapshots, snapshot]
    return { record, snapshot }
  }

  /**
   * Idempotent Simulated Order Execution with Append-Only Balance Journal
   * (reserve -> fill -> release). Replaying the exact same idempotencyKey
   * returns the cached receipt and writes ZERO duplicate ledger entries.
   */
  simulateOrder(params: {
    milestoneId: string
    side: "Yes" | "No"
    contracts: number
    idempotencyKey: string
  }): OrderResult {
    const key = params.idempotencyKey.trim()
    if (!key) {
      return {
        ok: false,
        idempotentReplay: false,
        error: "idempotencyKey (UUID) is required for retry-safe order execution.",
        idempotencyKey: "",
        ledgerEntriesCreated: [],
        balanceAfterUsd: this.getBalance(),
      }
    }

    // Idempotent deduplication check
    const prior = this.processedKeys.get(key)
    if (prior) {
      return {
        ...prior,
        idempotentReplay: true,
        ledgerEntriesCreated: [],
        balanceAfterUsd: this.getBalance(),
        market: this.markets.get(params.milestoneId),
      }
    }

    const record = this.markets.get(params.milestoneId)
    if (!record) {
      return {
        ok: false,
        idempotentReplay: false,
        error: "Milestone not found.",
        idempotencyKey: key,
        ledgerEntriesCreated: [],
        balanceAfterUsd: this.getBalance(),
      }
    }

    const latest = record.snapshots.at(-1)!
    const contracts = Math.max(1, Math.min(5000, Math.floor(params.contracts)))

    // Execution happens against MM Ask (Yes) or 1 - MM Bid (No)
    const execPrice =
      params.side === "Yes"
        ? latest.ask
        : clamp(1 - latest.bid, 0.01, 0.99)
    const execCents = Math.round(execPrice * 100)

    const notional = Number((contracts * (execCents / 100)).toFixed(2))
    const fee = Number((contracts * 0.01).toFixed(2))
    const reserveAmt = Number((notional + fee + 1.0).toFixed(2)) // slight price buffer
    const finalDebit = Number((notional + fee).toFixed(2))

    if (reserveAmt > this.balanceUsd) {
      return {
        ok: false,
        idempotentReplay: false,
        error: "Insufficient simulated desk balance.",
        idempotencyKey: key,
        ledgerEntriesCreated: [],
        balanceAfterUsd: this.getBalance(),
      }
    }

    // 1. Reserve funds
    this.balanceUsd = Number((this.balanceUsd - reserveAmt).toFixed(2))
    const e1 = this.appendLedger({
      idempotencyKey: key,
      type: "reserve",
      milestoneId: params.milestoneId,
      side: params.side,
      priceCents: execCents,
      contracts,
      amountUsd: -reserveAmt,
      note: `Reserve buying power for ${contracts} ${params.side} @ ${execCents}¢`,
    })

    // 2. Fill execution (updates SPOT price, NOT model reference probability!)
    const e2 = this.appendLedger({
      idempotencyKey: key,
      type: "fill",
      milestoneId: params.milestoneId,
      side: params.side,
      priceCents: execCents,
      contracts,
      amountUsd: -finalDebit,
      note: `Filled ${contracts} ${params.side} @ ${execCents}¢ (1¢ clearing fee)`,
    })

    // 3. Release unused buffer
    const releaseAmt = Number((reserveAmt - finalDebit).toFixed(2))
    this.balanceUsd = Number((this.balanceUsd + releaseAmt).toFixed(2))
    const e3 = this.appendLedger({
      idempotencyKey: key,
      type: "release",
      milestoneId: params.milestoneId,
      side: params.side,
      amountUsd: releaseAmt,
      note: "Release unused order reservation buffer",
    })

    // Update executed spot state (model reference remains unchanged!)
    const signedInv = params.side === "Yes" ? -contracts : contracts
    record.spot = {
      lastTradeCents: params.side === "Yes" ? execCents : 100 - execCents,
      tradeCount: record.spot.tradeCount + 1,
      totalVolumeUsd: Number((record.spot.totalVolumeUsd + notional).toFixed(2)),
      mmInventoryContracts: record.spot.mmInventoryContracts + signedInv,
      inventorySkewCents: Number(
        (
          clamp(
            -(record.spot.mmInventoryContracts + signedInv) * 0.00004,
            -0.04,
            0.04
          ) * 100
        ).toFixed(2)
      ),
    }

    const receipt: OrderResult = {
      ok: true,
      idempotentReplay: false,
      idempotencyKey: key,
      ledgerEntriesCreated: [e1, e2, e3],
      balanceAfterUsd: this.getBalance(),
      market: record,
    }

    this.processedKeys.set(key, receipt)
    return receipt
  }

  buildAuditBundle(milestoneId: string) {
    const record = this.markets.get(milestoneId)
    if (!record) return null

    const latest = record.snapshots.at(-1)!
    const replayed = computeGenesisSnapshot({
      contract: record.contract,
      evidence: record.evidence,
      version: latest.version,
      triggerReason: latest.triggerReason,
      referenceDate: latest.createdAt,
      inventoryContracts: 0,
    })

    return {
      modelVersion: GENESIS_MODEL_VERSION,
      contract: record.contract,
      evidence: record.evidence,
      snapshots: record.snapshots,
      spot: record.spot,
      deterministicReplayVerified:
        replayed.fairProbability === latest.fairProbability &&
        replayed.baseRate === latest.baseRate,
      replayedHash: replayed.replayHash,
      storedHash: latest.replayHash,
      ledgerForMarket: this.ledger.filter((l) => l.milestoneId === milestoneId),
    }
  }
}

const globalForGenesis = globalThis as unknown as {
  __preflopGenesisRegistry?: GenesisRegistry
}

export function getGenesisRegistry(): GenesisRegistry {
  if (!globalForGenesis.__preflopGenesisRegistry) {
    globalForGenesis.__preflopGenesisRegistry = new GenesisRegistry()
  }
  return globalForGenesis.__preflopGenesisRegistry
}
