export type Comparator = ">=" | "<=" | "="
export type SourceType = "issuer" | "official" | "third_party" | "synthetic"
export type MarketCategory = "Founder" | "Researcher" | "Creator"
export type QualityGrade = "A" | "B" | "C" | "D"
export type SupportLevel = "LOW" | "MEDIUM" | "HIGH"

export interface ResolutionSource {
  name: string
  tier: "primary" | "secondary" | "fallback"
  urlHint?: string
}

export interface MilestoneContract {
  id: string
  subjectId: string
  subjectName: string
  category: MarketCategory
  question: string
  metric: string
  comparator: Comparator
  threshold: number | string
  deadline: string // YYYY-MM-DD
  resolutionSources: ResolutionSource[]
  ambiguityScore: number // 0 (crystal clear) .. 100 (unresolvable)
  ambiguityFlags: string[]
  status: "draft" | "approved" | "open"
  version: number
  createdAt: string
}

export interface Evidence {
  id: string
  milestoneId: string
  observedAt: string // YYYY-MM-DD
  sourceUrl?: string
  sourceType: SourceType
  featureKey: string
  label: string
  rawValue: unknown
  normalizedValue: number // bounded [-2, 2]
  confidence: number // [0, 1]
  sourceIndependence: number // [0.5, 1.0]
  provenanceHash: string
}

export interface Driver {
  featureKey: string
  label: string
  direction: "+" | "-"
  logOddsDelta: number
  probabilityImpactPts: number
  reliability: number
  evidenceId: string
  detail: string
}

export interface MarketQuality {
  grade: QualityGrade
  resolutionAmbiguity: SupportLevel
  evidenceCoverageScore: number // 0..10
  baseRateSupport: SupportLevel
  issuerSupport: SupportLevel
  manipulationSensitivity: SupportLevel
  stale: boolean
  staleReason?: string
}

export interface SpreadDecomposition {
  sMin: number
  uncertaintyComponent: number
  stalenessComponent: number
  liquidityComponent: number
  totalSpread: number
}

export interface GenesisSnapshot {
  snapshotId: string
  version: number
  milestoneId: string
  modelVersion: string
  createdAt: string
  triggerReason: string
  cohortId: string
  cohortName: string
  cohortSampleSize: number
  cohortSuccesses: number
  rawBaseRate: number
  baseRate: number // Beta-Binomial shrunk prior p0
  fairProbability: number // [0.01, 0.99]
  lowerBound: number // 90% credible interval lower
  upperBound: number // 90% credible interval upper
  uncertainty: number // U in [0, 1]
  stalenessRisk: number // F in [0, 1]
  liquidityRisk: number // L in [0, 1]
  spread: number
  spreadBreakdown: SpreadDecomposition
  bid: number // probability in [0.01, 0.98]
  ask: number // probability in [0.02, 0.99]
  recommendedDepth: number // USD notional per side
  evidenceIds: string[]
  evidenceFreshAsOf: string
  staleAfter: string
  stalenessTriggers: string[]
  marketQuality: MarketQuality
  explanation: Driver[]
  computeTimeMs: number
  replayHash: string
}

export interface SimulatedSpotState {
  lastTradeCents: number | null
  tradeCount: number
  totalVolumeUsd: number
  mmInventoryContracts: number
  inventorySkewCents: number
}

export type LedgerEventType =
  | "deposit"
  | "reserve"
  | "fill"
  | "release"
  | "settlement"

export interface LedgerEntry {
  id: string
  seq: number
  timestamp: string
  idempotencyKey: string
  type: LedgerEventType
  milestoneId?: string
  side?: "Yes" | "No"
  priceCents?: number
  contracts?: number
  amountUsd: number
  balanceAfterUsd: number
  note: string
}

export interface PresetEvidenceEvent {
  id: string
  title: string
  description: string
  payload: Omit<Evidence, "id" | "milestoneId" | "provenanceHash">
}

export interface GenesisMarketRecord {
  contract: MilestoneContract
  evidence: Evidence[]
  snapshots: GenesisSnapshot[]
  spot: SimulatedSpotState
  presetEvents: PresetEvidenceEvent[]
}

export interface BacktestModelMetrics {
  modelId: string
  modelName: string
  purpose: string
  brierScore: number
  logLoss: number
  calibrationEce: number
  intervalCoverage90: number
  buckets: {
    bucket: string
    predictedAvg: number
    actualRate: number
    count: number
  }[]
}

export interface MarketMakingSimSummary {
  ordersSimulated: number
  avgSpreadCents: number
  fillRatePct: number
  inventoryVariance: number
  maxInventoryImbalance: number
  markToModelPnlUsd: number
}

export interface InvariantCheckResult {
  id: string
  label: string
  passed: boolean
  detail: string
}

export interface BacktestReport {
  casesEvaluated: number
  models: BacktestModelMetrics[]
  marketMaking: MarketMakingSimSummary
  invariants: InvariantCheckResult[]
  computedInMs: number
}
