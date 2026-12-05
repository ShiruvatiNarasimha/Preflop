import type {
  Driver,
  Evidence,
  GenesisSnapshot,
  MarketCategory,
  MarketQuality,
  MilestoneContract,
  QualityGrade,
  SupportLevel,
} from "./types"

export const GENESIS_MODEL_VERSION = "genesis-v1.2.0-beta-logit"

export interface CohortSpec {
  id: string
  name: string
  category: MarketCategory
  alpha0: number // Beta prior pseudo-successes
  beta0: number // Beta prior pseudo-failures
  yc: number // Historical cohort successes
  nc: number // Historical cohort observations
  stalenessWindowDays: number
  stalenessTriggers: string[]
  baseLiquidityRisk: number
}

export const COHORT_REGISTRY: Record<MarketCategory, CohortSpec> = {
  Founder: {
    id: "cohort-seed-saas-1m-18m",
    name: "Pre-Seed / Seed B2B SaaS → $1M ARR (18–24m horizon)",
    category: "Founder",
    alpha0: 3.0,
    beta0: 9.0,
    yc: 19,
    nc: 74,
    stalenessWindowDays: 30,
    stalenessTriggers: [
      "Funding event (Seed / Series A)",
      "Audited ARR / Stripe update",
      "30 days without verified telemetry",
    ],
    baseLiquidityRisk: 0.24,
  },
  Researcher: {
    id: "cohort-ml-tier1-first-author",
    name: "ML PhD / Staff Researcher → Tier-1 First-Author (NeurIPS/ICML/ICLR)",
    category: "Researcher",
    alpha0: 3.5,
    beta0: 6.5,
    yc: 31,
    nc: 88,
    stalenessWindowDays: 45,
    stalenessTriggers: [
      "New arXiv preprint submission",
      "OpenReview rebuttal / score release",
      "45 days without publication activity",
    ],
    baseLiquidityRisk: 0.28,
  },
  Creator: {
    id: "cohort-creator-500k-subs",
    name: "Mid-Tier Educational / Tech Creator → 500K Verified Subscribers",
    category: "Creator",
    alpha0: 2.5,
    beta0: 7.5,
    yc: 24,
    nc: 82,
    stalenessWindowDays: 21,
    stalenessTriggers: [
      "Verified platform subscriber milestone",
      "Breakout upload (>1M views)",
      "21 days without upload cadence telemetry",
    ],
    baseLiquidityRisk: 0.22,
  },
}

/**
 * Versioned feature coefficients w_i for logit(p) = logit(p0) + sum(lambda_i * w_i * f_i).
 * Kept strictly versioned and deterministic so every snapshot can be replayed bit-for-bit.
 */
export const FEATURE_WEIGHTS: Record<string, number> = {
  // Founder features
  arr_growth_percentile: 0.58,
  arr_gap_to_target: 0.48,
  funding_runway_signal: 0.52,
  founder_execution_track: 0.34,
  team_velocity: 0.24,
  seed_round_closed: 0.62,
  audited_arr_update: 0.56,
  // Researcher features
  prior_tier1_acceptances: 0.54,
  arxiv_preprint_velocity: 0.44,
  openreview_score_signal: 0.68,
  lab_coauthor_strength: 0.32,
  horizon_cycles_remaining: 0.36,
  // Creator features
  sub_growth_velocity: 0.56,
  subs_gap_to_target: 0.46,
  upload_cadence_consistency: 0.34,
  avg_view_retention: 0.38,
  breakout_video_event: 0.64,
  // Generic fallback for custom parsed milestones
  custom_evidence_signal: 0.42,
}

const SOURCE_RELIABILITY_WEIGHT: Record<Evidence["sourceType"], number> = {
  official: 1.0,
  third_party: 0.88,
  issuer: 0.78,
  synthetic: 0.72,
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val))
}

export function logit(p: number): number {
  const safe = clamp(p, 0.001, 0.999)
  return Math.log(safe / (1 - safe))
}

export function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x))
}

/**
 * Deterministic 64-bit-style hex hash (FNV-1a dual-lane) for provenance & replay verification.
 */
export function deterministicHash(input: string): string {
  let h1 = 0x811c9dc5
  let h2 = 0x01000193
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i)
    h1 ^= ch
    h1 = Math.imul(h1, 0x01000193)
    h2 ^= ch ^ (i & 0xff)
    h2 = Math.imul(h2, 0x85ebca6b)
  }
  const p1 = (h1 >>> 0).toString(16).padStart(8, "0")
  const p2 = (h2 >>> 0).toString(16).padStart(8, "0")
  return `${p1}${p2}`
}

export function computeEvidenceHash(
  ev: Omit<Evidence, "provenanceHash">
): string {
  return `ev_${deterministicHash(
    JSON.stringify({
      id: ev.id,
      milestoneId: ev.milestoneId,
      observedAt: ev.observedAt,
      sourceType: ev.sourceType,
      featureKey: ev.featureKey,
      rawValue: ev.rawValue,
      normalizedValue: ev.normalizedValue,
      confidence: ev.confidence,
    })
  )}`
}

export function daysBetween(isoEarlier: string, isoLater: string): number {
  const t1 = Date.parse(isoEarlier)
  const t2 = Date.parse(isoLater)
  if (!Number.isFinite(t1) || !Number.isFinite(t2)) return 0
  return Math.max(0, Math.round((t2 - t1) / (1000 * 60 * 60 * 24)))
}

export function addDaysIso(isoDate: string, days: number): string {
  const base = Date.parse(isoDate)
  if (!Number.isFinite(base)) return isoDate
  const d = new Date(base + days * 24 * 60 * 60 * 1000)
  return d.toISOString().slice(0, 10)
}

/**
 * Core Pure Deterministic Genesis Calculation
 * Spec guarantees:
 * - <500ms (actually <1ms)
 * - 100% deterministic replay from (contract, evidence[], referenceDate, version)
 * - fairProbability strictly in [0.01, 0.99]
 * - bid < fairProbability < ask
 * - spread monotonically widens as uncertainty, staleness, or liquidity risk rises
 */
export function computeGenesisSnapshot(params: {
  contract: MilestoneContract
  evidence: Evidence[]
  version: number
  triggerReason: string
  referenceDate?: string // YYYY-MM-DD, defaults to latest evidence date or 2026-12-03
  inventoryContracts?: number
}): GenesisSnapshot {
  const t0 =
    typeof performance !== "undefined" ? performance.now() : Date.now()

  const {
    contract,
    evidence,
    version,
    triggerReason,
    inventoryContracts = 0,
  } = params

  const cohort = COHORT_REGISTRY[contract.category] ?? COHORT_REGISTRY.Founder

  // Determine canonical reference date
  const latestEvidenceDate =
    evidence.length > 0
      ? evidence
          .map((e) => e.observedAt)
          .sort()
          .at(-1)!
      : "2026-12-03"
  const asOfDate = params.referenceDate ?? latestEvidenceDate

  // 1. Hierarchical Beta-Binomial shrinkage for cohort prior p0
  // theta_c | y_c, n_c ~ Beta(alpha0 + yc, beta0 + nc - yc)
  const alphaPost = cohort.alpha0 + cohort.yc
  const betaPost = cohort.beta0 + (cohort.nc - cohort.yc)
  const rawBaseRate = cohort.yc / Math.max(1, cohort.nc)
  const shrunkBaseRate = alphaPost / (alphaPost + betaPost)
  const cohortVariance =
    (alphaPost * betaPost) /
    (Math.pow(alphaPost + betaPost, 2) * (alphaPost + betaPost + 1))

  // 2. Log-odds Bayesian evidence update: logit(p) = logit(p0) + sum(lambda_i * w_i * f_i)
  const baseLogit = logit(shrunkBaseRate)
  let cumulativeLogOddsDelta = 0
  const drivers: Driver[] = []

  // Sort evidence deterministically by (observedAt, id) so order never affects replay
  const orderedEvidence = [...evidence].sort((a, b) =>
    a.observedAt === b.observedAt
      ? a.id.localeCompare(b.id)
      : a.observedAt.localeCompare(b.observedAt)
  )

  let maxFreshnessAgeDays = 0
  let totalReliability = 0

  for (const ev of orderedEvidence) {
    const ageDays = daysBetween(ev.observedAt, asOfDate)
    if (ageDays > maxFreshnessAgeDays) maxFreshnessAgeDays = ageDays

    // Exponential freshness decay relative to cohort staleness window
    const freshnessMultiplier = clamp(
      Math.exp(-Math.max(0, ageDays - cohort.stalenessWindowDays * 0.4) / (cohort.stalenessWindowDays * 1.8)),
      0.25,
      1.0
    )
    const sourceWeight = SOURCE_RELIABILITY_WEIGHT[ev.sourceType] ?? 0.75
    const lambda = Number(
      clamp(
        ev.confidence * freshnessMultiplier * sourceWeight * ev.sourceIndependence,
        0.1,
        1.0
      ).toFixed(3)
    )
    totalReliability += lambda

    const wi = FEATURE_WEIGHTS[ev.featureKey] ?? FEATURE_WEIGHTS.custom_evidence_signal!
    const fi = clamp(ev.normalizedValue, -2, 2)
    const delta = lambda * wi * fi

    const beforeProb = sigmoid(baseLogit + cumulativeLogOddsDelta)
    cumulativeLogOddsDelta += delta
    const afterProb = sigmoid(baseLogit + cumulativeLogOddsDelta)

    drivers.push({
      featureKey: ev.featureKey,
      label: ev.label,
      direction: delta >= 0 ? "+" : "-",
      logOddsDelta: Number(delta.toFixed(4)),
      probabilityImpactPts: Number(((afterProb - beforeProb) * 100).toFixed(1)),
      reliability: lambda,
      evidenceId: ev.id,
      detail: `${ev.sourceType} · observed ${ev.observedAt} · conf ${Math.round(ev.confidence * 100)}%`,
    })
  }

  // Sort drivers by absolute impact for crisp explainability
  drivers.sort((a, b) => Math.abs(b.logOddsDelta) - Math.abs(a.logOddsDelta))

  const fairProbability = Number(
    clamp(sigmoid(baseLogit + cumulativeLogOddsDelta), 0.01, 0.99).toFixed(4)
  )

  // 3. Explicit Uncertainty (U), Staleness Risk (F), Liquidity Risk (L)
  const evidenceCoverageScore = clamp(
    Math.round(Math.min(10, totalReliability * 2.1 + (orderedEvidence.length > 0 ? 1 : 0))),
    1,
    10
  )

  const latestAgeDays = daysBetween(latestEvidenceDate, asOfDate)
  const stale = latestAgeDays > cohort.stalenessWindowDays
  const stalenessRisk = Number(
    clamp(latestAgeDays / (cohort.stalenessWindowDays * 2), 0, 1).toFixed(3)
  )

  const ambiguityPenalty = (contract.ambiguityScore / 100) * 0.35
  const coverageGap = (10 - evidenceCoverageScore) / 10
  const uncertainty = Number(
    clamp(
      Math.sqrt(cohortVariance) * 2.2 + coverageGap * 0.32 + ambiguityPenalty + stalenessRisk * 0.2,
      0.08,
      0.92
    ).toFixed(3)
  )

  const liquidityRisk = Number(
    clamp(cohort.baseLiquidityRisk + (stale ? 0.18 : 0) + ambiguityPenalty * 0.4, 0.1, 0.85).toFixed(3)
  )

  // 90% Credible Interval (z = 1.645 in log-odds space so bounds stay cleanly inside [0.01, 0.99])
  const logitStd = 0.25 + uncertainty * 1.15
  const fairLogit = logit(fairProbability)
  const lowerBound = Number(
    clamp(sigmoid(fairLogit - 1.645 * logitStd), 0.01, fairProbability - 0.01).toFixed(4)
  )
  const upperBound = Number(
    clamp(sigmoid(fairLogit + 1.645 * logitStd), fairProbability + 0.01, 0.99).toFixed(4)
  )

  // 4. Uncertainty -> Market-Maker Quoting & Depth Policy
  // s = s_min + k_u * U + k_f * F + k_l * L
  const sMin = 0.02 // 2 cents minimum tick spread
  const kU = 0.14
  const kF = 0.09
  const kL = 0.06
  const uncertaintyComponent = Number((kU * uncertainty).toFixed(4))
  const stalenessComponent = Number((kF * stalenessRisk).toFixed(4))
  const liquidityComponent = Number((kL * liquidityRisk).toFixed(4))
  const totalSpread = Number(
    clamp(
      sMin + uncertaintyComponent + stalenessComponent + liquidityComponent,
      0.02,
      0.32
    ).toFixed(4)
  )

  // Optional Avellaneda-Stoikov-style inventory skew (0 at genesis)
  const inventorySkew = clamp(-inventoryContracts * 0.00004, -0.04, 0.04)
  const halfSpread = totalSpread / 2
  const bid = Number(
    clamp(
      Math.min(fairProbability - 0.01, fairProbability - halfSpread + inventorySkew),
      0.01,
      0.98
    ).toFixed(4)
  )
  const ask = Number(
    clamp(
      Math.max(fairProbability + 0.01, fairProbability + halfSpread + inventorySkew),
      0.02,
      0.99
    ).toFixed(4)
  )

  // Suggested opening depth ($ notional/side before spread expansion)
  const rawDepth = 1000 * (1 - uncertainty * 0.65) * (stale ? 0.5 : 1)
  const recommendedDepth = Math.max(
    150,
    Math.round(rawDepth / 50) * 50
  )

  // 5. Market Quality Grading
  const resolutionAmbiguity: SupportLevel =
    contract.ambiguityScore <= 20
      ? "LOW"
      : contract.ambiguityScore <= 50
        ? "MEDIUM"
        : "HIGH"

  const baseRateSupport: SupportLevel =
    cohort.nc >= 80 ? "HIGH" : cohort.nc >= 40 ? "MEDIUM" : "LOW"

  const issuerSupport: SupportLevel =
    evidenceCoverageScore >= 7
      ? "HIGH"
      : evidenceCoverageScore >= 4
        ? "MEDIUM"
        : "LOW"

  const manipulationSensitivity: SupportLevel =
    contract.resolutionSources.some((s) => s.tier === "primary") &&
    contract.ambiguityScore <= 25
      ? "LOW"
      : contract.ambiguityScore <= 50
        ? "MEDIUM"
        : "HIGH"

  let gradeScore = 100
  if (resolutionAmbiguity === "MEDIUM") gradeScore -= 18
  if (resolutionAmbiguity === "HIGH") gradeScore -= 40
  if (stale) gradeScore -= 24
  if (issuerSupport === "MEDIUM") gradeScore -= 10
  if (issuerSupport === "LOW") gradeScore -= 22
  if (baseRateSupport === "MEDIUM") gradeScore -= 6
  if (uncertainty > 0.55) gradeScore -= 12

  const grade: QualityGrade =
    gradeScore >= 85
      ? "A"
      : gradeScore >= 70
        ? "B"
        : gradeScore >= 52
          ? "C"
          : "D"

  const marketQuality: MarketQuality = {
    grade,
    resolutionAmbiguity,
    evidenceCoverageScore,
    baseRateSupport,
    issuerSupport,
    manipulationSensitivity,
    stale,
    staleReason: stale
      ? `Latest verified evidence is ${latestAgeDays}d old (exceeds ${cohort.stalenessWindowDays}d freshness window)`
      : undefined,
  }

  const staleAfter = addDaysIso(latestEvidenceDate, cohort.stalenessWindowDays)
  const evidenceIds = orderedEvidence.map((e) => e.id)

  const replayPayload = JSON.stringify({
    modelVersion: GENESIS_MODEL_VERSION,
    contractId: contract.id,
    contractVersion: contract.version,
    evidenceHashes: orderedEvidence.map((e) => e.provenanceHash),
    asOfDate,
    fairProbability,
    bid,
    ask,
  })
  const replayHash = `snap_${deterministicHash(replayPayload)}`

  const t1 =
    typeof performance !== "undefined" ? performance.now() : Date.now()

  return {
    snapshotId: `${contract.id}-v${version}`,
    version,
    milestoneId: contract.id,
    modelVersion: GENESIS_MODEL_VERSION,
    createdAt: asOfDate,
    triggerReason,
    cohortId: cohort.id,
    cohortName: cohort.name,
    cohortSampleSize: cohort.nc,
    cohortSuccesses: cohort.yc,
    rawBaseRate: Number(rawBaseRate.toFixed(4)),
    baseRate: Number(shrunkBaseRate.toFixed(4)),
    fairProbability,
    lowerBound,
    upperBound,
    uncertainty,
    stalenessRisk,
    liquidityRisk,
    spread: totalSpread,
    spreadBreakdown: {
      sMin,
      uncertaintyComponent,
      stalenessComponent,
      liquidityComponent,
      totalSpread,
    },
    bid,
    ask,
    recommendedDepth,
    evidenceIds,
    evidenceFreshAsOf: latestEvidenceDate,
    staleAfter,
    stalenessTriggers: cohort.stalenessTriggers,
    marketQuality,
    explanation: drivers,
    computeTimeMs: Number(Math.max(0.1, t1 - t0).toFixed(2)),
    replayHash,
  }
}
