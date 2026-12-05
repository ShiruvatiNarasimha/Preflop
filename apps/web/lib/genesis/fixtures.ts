import { computeEvidenceHash, computeGenesisSnapshot } from "./math"
import type { Evidence, GenesisMarketRecord, MilestoneContract } from "./types"

function makeEv(
  milestoneId: string,
  ev: Omit<Evidence, "milestoneId" | "provenanceHash">
): Evidence {
  const full = { ...ev, milestoneId }
  return {
    ...full,
    provenanceHash: computeEvidenceHash(full),
  }
}

/**
 * Exact three fictional/synthetic fixture markets from the Genesis specification:
 * 1. Founder: Maya Labs ($1M TTM ARR by 2028-06-30)
 * 2. Researcher: Dr. Arjun Rao (NeurIPS / ICML / ICLR first-author by 2027-12-31)
 * 3. Creator: Elena Park (500,000 verified subscribers by 2027-09-30)
 */
export function buildInitialFixtures(): GenesisMarketRecord[] {
  // 1. FOUNDER FIXTURE — Maya Labs
  const mayaContract: MilestoneContract = {
    id: "ms-maya-labs-1m-arr",
    subjectId: "maya-labs",
    subjectName: "Maya Chen (Maya Labs)",
    category: "Founder",
    question: "Will Maya Labs reach $1,000,000 trailing-12-month ARR by 2028-06-30?",
    metric: "Trailing-12-Month ARR (USD)",
    comparator: ">=",
    threshold: 1_000_000,
    deadline: "2028-06-30",
    resolutionSources: [
      {
        name: "Read-Only Stripe / Baremetrics Revenue Attestation",
        tier: "primary",
      },
      {
        name: "CPA-Reviewed Annual Financial Statement",
        tier: "secondary",
      },
    ],
    ambiguityScore: 10,
    ambiguityFlags: [],
    status: "approved",
    version: 1,
    createdAt: "2026-12-03",
  }

  const mayaEvidence: Evidence[] = [
    makeEv(mayaContract.id, {
      id: "ev-maya-1",
      observedAt: "2026-12-03",
      sourceType: "official",
      featureKey: "arr_growth_percentile",
      label: "Current ARR growth percentile vs seed-stage SaaS cohort ($90K → $210K in 6m)",
      rawValue: { current_arr: 210_000, arr_6m_ago: 90_000, multiple_6m: 2.33 },
      normalizedValue: 1.15,
      confidence: 0.94,
      sourceIndependence: 0.95,
    }),
    makeEv(mayaContract.id, {
      id: "ev-maya-2",
      observedAt: "2026-12-03",
      sourceType: "third_party",
      featureKey: "founder_execution_track",
      label: "Prior founder execution evidence (pre-seed $850K raised, 4-person shipping team)",
      rawValue: { funding_stage: "pre_seed", funding_raised: 850_000, team_size: 4, prior_company_exit: false },
      normalizedValue: 0.55,
      confidence: 0.88,
      sourceIndependence: 0.9,
    }),
    makeEv(mayaContract.id, {
      id: "ev-maya-3",
      observedAt: "2026-12-03",
      sourceType: "official",
      featureKey: "arr_gap_to_target",
      label: "Remaining ~4.76× ARR expansion required inside 18-month horizon",
      rawValue: { current_arr: 210_000, target_arr: 1_000_000, months_to_deadline: 18 },
      normalizedValue: -0.78,
      confidence: 0.96,
      sourceIndependence: 1.0,
    }),
    makeEv(mayaContract.id, {
      id: "ev-maya-4",
      observedAt: "2026-11-28",
      sourceType: "issuer",
      featureKey: "team_velocity",
      label: "Enterprise design-partner pipeline & 4-engineer shipping cadence",
      rawValue: { team_size: 4, design_partners: 6 },
      normalizedValue: 0.42,
      confidence: 0.82,
      sourceIndependence: 0.8,
    }),
  ]

  const mayaV1 = computeGenesisSnapshot({
    contract: mayaContract,
    evidence: mayaEvidence,
    version: 1,
    triggerReason: "Initial market genesis (pre-trade)",
    referenceDate: "2026-12-03",
  })

  // 2. RESEARCHER FIXTURE — Dr. Arjun Rao
  const arjunContract: MilestoneContract = {
    id: "ms-arjun-rao-tier1-paper",
    subjectId: "arjun-rao",
    subjectName: "Dr. Arjun Rao",
    category: "Researcher",
    question:
      "Will Dr. Arjun Rao publish a first-author paper at NeurIPS, ICML or ICLR by 2027-12-31?",
    metric: "First-Author Peer-Reviewed Publication",
    comparator: "=",
    threshold: "Accepted at NeurIPS, ICML, or ICLR",
    deadline: "2027-12-31",
    resolutionSources: [
      {
        name: "Official NeurIPS / ICML / ICLR Proceedings & OpenReview",
        tier: "primary",
      },
      {
        name: "DBLP / Semantic Scholar Verified Proceedings",
        tier: "secondary",
      },
    ],
    ambiguityScore: 8,
    ambiguityFlags: [],
    status: "approved",
    version: 1,
    createdAt: "2026-12-03",
  }

  const arjunEvidence: Evidence[] = [
    makeEv(arjunContract.id, {
      id: "ev-arjun-1",
      observedAt: "2026-12-01",
      sourceType: "official",
      featureKey: "prior_tier1_acceptances",
      label: "2 prior NeurIPS/ICLR co-authored acceptances in last 24 months",
      rawValue: { prior_tier1_papers: 2, first_author_prior: 1 },
      normalizedValue: 0.85,
      confidence: 0.98,
      sourceIndependence: 1.0,
    }),
    makeEv(arjunContract.id, {
      id: "ev-arjun-2",
      observedAt: "2026-11-22",
      sourceType: "official",
      featureKey: "arxiv_preprint_velocity",
      label: "Active systems-ML arXiv preprint with reproducible benchmark repo",
      rawValue: { preprints_12m: 2, github_stars: 640 },
      normalizedValue: 0.62,
      confidence: 0.92,
      sourceIndependence: 0.95,
    }),
    makeEv(arjunContract.id, {
      id: "ev-arjun-3",
      observedAt: "2026-12-03",
      sourceType: "third_party",
      featureKey: "horizon_cycles_remaining",
      label: "3 remaining submission cycles (ICML 2027, NeurIPS 2027, ICLR 2028 cutoff)",
      rawValue: { cycles_remaining: 3, acceptance_rate: 0.24 },
      normalizedValue: 0.35,
      confidence: 0.9,
      sourceIndependence: 0.9,
    }),
  ]

  const arjunV1 = computeGenesisSnapshot({
    contract: arjunContract,
    evidence: arjunEvidence,
    version: 1,
    triggerReason: "Initial market genesis (pre-trade)",
    referenceDate: "2026-12-03",
  })

  // 3. CREATOR FIXTURE — Elena Park
  const elenaContract: MilestoneContract = {
    id: "ms-elena-park-500k-subs",
    subjectId: "elena-park",
    subjectName: "Elena Park",
    category: "Creator",
    question:
      "Will Elena Park reach 500,000 verified subscribers by 2027-09-30?",
    metric: "Verified Subscribers",
    comparator: ">=",
    threshold: 500_000,
    deadline: "2027-09-30",
    resolutionSources: [
      {
        name: "YouTube Data API v3 Verified Channel Statistics",
        tier: "primary",
      },
      {
        name: "UTC 23:59 Archived Public Channel Snapshot",
        tier: "secondary",
      },
    ],
    ambiguityScore: 12,
    ambiguityFlags: [],
    status: "approved",
    version: 1,
    createdAt: "2026-12-03",
  }

  const elenaEvidence: Evidence[] = [
    makeEv(elenaContract.id, {
      id: "ev-elena-1",
      observedAt: "2026-12-02",
      sourceType: "official",
      featureKey: "sub_growth_velocity",
      label: "90-day net subscriber velocity (+28K/quarter, 245K current)",
      rawValue: { current_subs: 245_000, subs_90d_ago: 217_000 },
      normalizedValue: 0.72,
      confidence: 0.96,
      sourceIndependence: 1.0,
    }),
    makeEv(elenaContract.id, {
      id: "ev-elena-2",
      observedAt: "2026-12-02",
      sourceType: "official",
      featureKey: "subs_gap_to_target",
      label: "Requires +255K net new subscribers (~2.04× base) in 10 months",
      rawValue: { current_subs: 245_000, target_subs: 500_000, months_left: 10 },
      normalizedValue: -0.52,
      confidence: 0.95,
      sourceIndependence: 1.0,
    }),
    makeEv(elenaContract.id, {
      id: "ev-elena-3",
      observedAt: "2026-11-29",
      sourceType: "third_party",
      featureKey: "upload_cadence_consistency",
      label: "Consistent weekly long-form cadence (48 uploads / 12 months)",
      rawValue: { uploads_12m: 48, avg_retention_pct: 56 },
      normalizedValue: 0.6,
      confidence: 0.88,
      sourceIndependence: 0.9,
    }),
  ]

  const elenaV1 = computeGenesisSnapshot({
    contract: elenaContract,
    evidence: elenaEvidence,
    version: 1,
    triggerReason: "Initial market genesis (pre-trade)",
    referenceDate: "2026-12-03",
  })

  return [
    {
      contract: mayaContract,
      evidence: mayaEvidence,
      snapshots: [mayaV1],
      spot: {
        lastTradeCents: null,
        tradeCount: 0,
        totalVolumeUsd: 0,
        mmInventoryContracts: 0,
        inventorySkewCents: 0,
      },
      presetEvents: [
        {
          id: "evt-maya-seed",
          title: "Seed Round Closed ($3.0M)",
          description:
            "Observed 2027-02-10 · Official filing · confidence 1.0 — recomputes reference prior while leaving last traded spot untouched.",
          payload: {
            observedAt: "2027-02-10",
            sourceType: "official",
            featureKey: "seed_round_closed",
            label: "Seed round closed ($3.0M institutional lead, 24m runway)",
            rawValue: { event: "seed_round_closed", amount: 3_000_000 },
            normalizedValue: 1.05,
            confidence: 1.0,
            sourceIndependence: 1.0,
          },
        },
        {
          id: "evt-maya-arr",
          title: "Audited ARR Update ($420K)",
          description:
            "Observed 2027-03-15 · Stripe read-only attestation · 2× expansion in 90 days.",
          payload: {
            observedAt: "2027-03-15",
            sourceType: "official",
            featureKey: "audited_arr_update",
            label: "Audited TTM ARR reaches $420K (+100% since Dec 2026)",
            rawValue: { current_arr: 420_000, verified_via: "stripe_readonly" },
            normalizedValue: 0.95,
            confidence: 0.98,
            sourceIndependence: 1.0,
          },
        },
      ],
    },
    {
      contract: arjunContract,
      evidence: arjunEvidence,
      snapshots: [arjunV1],
      spot: {
        lastTradeCents: null,
        tradeCount: 0,
        totalVolumeUsd: 0,
        mmInventoryContracts: 0,
        inventorySkewCents: 0,
      },
      presetEvents: [
        {
          id: "evt-arjun-openreview",
          title: "OpenReview Top-10% Reviewer Scores (7/7/8)",
          description:
            "Observed 2027-03-04 · Official OpenReview forum · strong accept signal.",
          payload: {
            observedAt: "2027-03-04",
            sourceType: "official",
            featureKey: "openreview_score_signal",
            label: "ICML 2027 OpenReview scores 7/7/8 (top 10% percentile)",
            rawValue: { scores: [7, 7, 8], venue: "ICML 2027" },
            normalizedValue: 1.25,
            confidence: 0.97,
            sourceIndependence: 1.0,
          },
        },
      ],
    },
    {
      contract: elenaContract,
      evidence: elenaEvidence,
      snapshots: [elenaV1],
      spot: {
        lastTradeCents: null,
        tradeCount: 0,
        totalVolumeUsd: 0,
        mmInventoryContracts: 0,
        inventorySkewCents: 0,
      },
      presetEvents: [
        {
          id: "evt-elena-breakout",
          title: "Breakout Documentary Upload (2.4M Views)",
          description:
            "Observed 2027-01-22 · YouTube API v3 · +64K net subscribers in 14 days.",
          payload: {
            observedAt: "2027-01-22",
            sourceType: "official",
            featureKey: "breakout_video_event",
            label: "Breakout upload hits 2.4M views (+64K verified subs in 14d)",
            rawValue: { views_14d: 2_400_000, net_subs_added: 64_000 },
            normalizedValue: 1.18,
            confidence: 0.98,
            sourceIndependence: 1.0,
          },
        },
      ],
    },
  ]
}
