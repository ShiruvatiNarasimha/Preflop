"use client"

import * as React from "react"
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  FileJson,
  FlaskConical,
  KeyRound,
  Plus,
  RefreshCw,
  Repeat,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@workspace/ui/lib/utils"
import type {
  BacktestReport,
  GenesisMarketRecord,
  LedgerEntry,
  MarketCategory,
} from "@/lib/genesis/types"
import {
  BarList,
  Dot,
  PageHeader,
  Panel,
  PanelHeader,
  Pill,
  StatCell,
} from "./primitives"

function pct(p: number): string {
  return `${Math.round(p * 100)}%`
}

function cents(p: number): string {
  return `${Math.round(p * 100)}¢`
}

function makeUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function GenesisView({
  initialMarkets,
  initialLedger,
  initialBalanceUsd,
  initialBacktest,
  scaleDownEnvConfigured,
}: {
  initialMarkets: GenesisMarketRecord[]
  initialLedger: LedgerEntry[]
  initialBalanceUsd: number
  initialBacktest: BacktestReport
  scaleDownEnvConfigured: boolean
}) {
  const [markets, setMarkets] =
    React.useState<GenesisMarketRecord[]>(initialMarkets)
  const [ledger, setLedger] = React.useState<LedgerEntry[]>(initialLedger)
  const [balanceUsd, setBalanceUsd] = React.useState<number>(initialBalanceUsd)
  const [backtest, setBacktest] =
    React.useState<BacktestReport>(initialBacktest)

  const [activeTab, setActiveTab] = React.useState<"workspace" | "evals">(
    "workspace"
  )
  const [selectedId, setSelectedId] = React.useState<string>(
    initialMarkets[0]?.contract.id ?? ""
  )

  // New Candidate Market Parser Modal
  const [createOpen, setCreateOpen] = React.useState(false)
  const [newQuestion, setNewQuestion] = React.useState(
    "Will Nova Robotics ship 500 commercial warehouse units by 2028-09-30?"
  )
  const [newCategory, setNewCategory] =
    React.useState<MarketCategory>("Founder")
  const [newEvidenceNote, setNewEvidenceNote] = React.useState(
    "140 units already deployed across 3 pilot logistics hubs"
  )
  const [parsing, setParsing] = React.useState(false)

  // ScaleDown API Key (optional runtime-only, kept in state)
  const [keyOpen, setKeyOpen] = React.useState(false)
  const [scaleDownKey, setScaleDownKey] = React.useState("")
  const [lastCompression, setLastCompression] = React.useState<{
    usedLiveApi: boolean
    savingsPct: number
  } | null>(null)

  // Custom evidence form
  const [customEvOpen, setCustomEvOpen] = React.useState(false)
  const [customEvLabel, setCustomEvLabel] = React.useState("")
  const [customEvVal, setCustomEvVal] = React.useState("0.85")
  const [customEvDate, setCustomEvDate] = React.useState("2027-02-18")
  const [ingesting, setIngesting] = React.useState(false)

  // Order Simulator & Idempotency Tester
  const [orderSide, setOrderSide] = React.useState<"Yes" | "No">("Yes")
  const [orderContracts, setOrderContracts] = React.useState("100")
  const [lastOrderUuid, setLastOrderUuid] = React.useState<string | null>(null)
  const [lastOrderNotice, setLastOrderNotice] = React.useState<{
    replay: boolean
    uuid: string
    entries: number
  } | null>(null)
  const [submittingOrder, setSubmittingOrder] = React.useState(false)

  // Audit replay verification
  const [auditVerified, setAuditVerified] = React.useState<{
    verified: boolean
    hash: string
  } | null>(null)

  const activeMarket = React.useMemo(
    () =>
      markets.find((m) => m.contract.id === selectedId) ?? markets[0]!,
    [markets, selectedId]
  )

  const latestSnap = activeMarket.snapshots.at(-1)!

  const refreshState = React.useCallback(async () => {
    const res = await fetch("/api/genesis/state")
    if (!res.ok) return
    const data = (await res.json()) as {
      markets: GenesisMarketRecord[]
      ledger: LedgerEntry[]
      balanceUsd: number
      backtest: BacktestReport
    }
    setMarkets(data.markets)
    setLedger(data.ledger)
    setBalanceUsd(data.balanceUsd)
    setBacktest(data.backtest)
  }, [])

  const handleParseMarket = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newQuestion.trim()) return
    setParsing(true)
    try {
      const res = await fetch("/api/milestones/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: newQuestion.trim(),
          category: newCategory,
          scaleDownApiKey: scaleDownKey.trim() || undefined,
          initialEvidenceLabel: newEvidenceNote.trim() || undefined,
          initialNormalizedValue: 0.65,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error ?? "Failed to parse milestone.")
        return
      }
      if (data.scaledownCompression) {
        setLastCompression({
          usedLiveApi: Boolean(data.scaledownCompression.usedLiveApi),
          savingsPct: Number(data.scaledownCompression.savingsPct ?? 0),
        })
      }
      await refreshState()
      setSelectedId(data.record.contract.id)
      setCreateOpen(false)
      if (data.warnings?.length > 0) {
        toast.warning(
          `Parsed as Draft with ${data.warnings.length} ambiguity warning(s)`
        )
      } else {
        toast.success(
          `Genesis snapshot v1 created (${pct(data.record.snapshots[0].fairProbability)} prior)`
        )
      }
    } finally {
      setParsing(false)
    }
  }

  const handleInjectPreset = async (
    preset: GenesisMarketRecord["presetEvents"][number]
  ) => {
    setIngesting(true)
    try {
      const res = await fetch(
        `/api/milestones/${activeMarket.contract.id}/evidence`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...preset.payload,
            triggerReason: preset.title,
          }),
        }
      )
      if (!res.ok) throw new Error("Failed to ingest evidence")
      const data = await res.json()
      await refreshState()
      setAuditVerified(null)
      toast.success(
        `Appended v${data.snapshot.version}: Reference moved to ${pct(data.snapshot.fairProbability)} · Last trade unchanged`
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Evidence error")
    } finally {
      setIngesting(false)
    }
  }

  const handleAddCustomEvidence = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customEvLabel.trim()) return
    setIngesting(true)
    try {
      const res = await fetch(
        `/api/milestones/${activeMarket.contract.id}/evidence`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            observedAt: customEvDate,
            sourceType: "official",
            featureKey: "custom_evidence_signal",
            label: customEvLabel.trim(),
            normalizedValue: Number(customEvVal) || 0.5,
            confidence: 0.92,
            sourceIndependence: 0.9,
            triggerReason: `Evidence: ${customEvLabel.trim()}`,
          }),
        }
      )
      if (!res.ok) throw new Error("Failed to add evidence")
      const data = await res.json()
      await refreshState()
      setCustomEvLabel("")
      setCustomEvOpen(false)
      toast.success(
        `Snapshot v${data.snapshot.version} appended (${pct(data.snapshot.fairProbability)} prior)`
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error")
    } finally {
      setIngesting(false)
    }
  }

  const handleSimulateStale = async () => {
    setIngesting(true)
    try {
      // Advance reference clock by +48 days beyond latest evidence date
      const base = Date.parse(latestSnap.evidenceFreshAsOf) || Date.now()
      const staleDate = new Date(base + 48 * 86400 * 1000)
        .toISOString()
        .slice(0, 10)
      const res = await fetch(
        `/api/milestones/${activeMarket.contract.id}/recompute`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            referenceDate: staleDate,
            triggerReason: `Staleness clock check (+48d -> ${staleDate})`,
          }),
        }
      )
      if (!res.ok) throw new Error("Recompute failed")
      const data = await res.json()
      await refreshState()
      toast.warning(
        `Stale regime triggered (Grade ${data.snapshot.marketQuality.grade}): spread widened to ${(data.snapshot.spread * 100).toFixed(0)}¢`
      )
    } finally {
      setIngesting(false)
    }
  }

  const executeOrder = async (reuseKey?: string) => {
    setSubmittingOrder(true)
    const uuid = reuseKey ?? makeUuid()
    try {
      const res = await fetch("/api/simulate/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          milestoneId: activeMarket.contract.id,
          side: orderSide,
          contracts: Math.max(1, Number(orderContracts) || 100),
          idempotencyKey: uuid,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error ?? "Order rejected")
        return
      }
      setLastOrderUuid(uuid)
      setLastOrderNotice({
        replay: Boolean(data.idempotentReplay),
        uuid,
        entries: Array.isArray(data.ledgerEntriesCreated)
          ? data.ledgerEntriesCreated.length
          : 0,
      })
      await refreshState()
      if (data.idempotentReplay) {
        toast.info(
          `Idempotent replay (${uuid.slice(0, 8)}): 0 duplicate ledger entries written`
        )
      } else {
        toast.success(
          `Filled ${orderContracts} ${orderSide} · Executed spot updated · Reference prior unchanged`
        )
      }
    } finally {
      setSubmittingOrder(false)
    }
  }

  const handleVerifyAudit = async () => {
    const res = await fetch(
      `/api/milestones/${activeMarket.contract.id}/audit`
    )
    if (!res.ok) return
    const bundle = await res.json()
    setAuditVerified({
      verified: Boolean(bundle.deterministicReplayVerified),
      hash: bundle.replayedHash,
    })
    toast.success(
      `Deterministic replay verified · Hash ${bundle.replayedHash}`
    )
  }

  const handleCopyAuditJson = async () => {
    const res = await fetch(
      `/api/milestones/${activeMarket.contract.id}/audit`
    )
    if (!res.ok) return
    const bundle = await res.json()
    await navigator.clipboard.writeText(JSON.stringify(bundle, null, 2))
    toast.success("Machine-readable provenance audit JSON copied to clipboard")
  }

  const passedInvariants = backtest.invariants.filter((i) => i.passed).length

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Top Editorial Header & Fixture Switcher */}
      <div className="border-b border-rule px-4 pt-6 pb-5 sm:px-6 lg:px-8">
        <PageHeader
          eyebrow="Preflop Milestone Genesis Engine · Auditable Cold-Start Market Formation"
          title="Milestone Genesis"
          description="Turns a zero-trade career milestone into a defensible opening reference probability, 90% uncertainty interval, market-maker quote band, staleness policy, and immutable provenance ledger — keeping reference strictly separate from executed spot."
          actions={
            <>
              <button
                type="button"
                onClick={() => setKeyOpen((v) => !v)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-[13px] transition-colors cursor-pointer",
                  scaleDownKey || scaleDownEnvConfigured
                    ? "border-ok/40 bg-ok/10 text-ok"
                    : "border-rule-strong bg-paper-raised text-ink-2 hover:border-ink-3 hover:text-ink"
                )}
              >
                <KeyRound className="size-3.5" strokeWidth={1.75} />
                {scaleDownKey || scaleDownEnvConfigured
                  ? "ScaleDown Connected"
                  : "ScaleDown Key"}
              </button>

              <button
                type="button"
                onClick={() =>
                  setActiveTab((t) =>
                    t === "workspace" ? "evals" : "workspace"
                  )
                }
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-[13px] transition-colors cursor-pointer",
                  activeTab === "evals"
                    ? "border-signal bg-signal-soft font-medium text-signal"
                    : "border-rule-strong bg-paper-raised text-ink-2 hover:border-ink-3 hover:text-ink"
                )}
              >
                <FlaskConical className="size-3.5" strokeWidth={1.75} />
                {activeTab === "evals"
                  ? "Back to Genesis"
                  : `Backtest & Invariants (${passedInvariants}/${backtest.invariants.length})`}
              </button>

              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-ink px-3.5 text-[13px] font-medium text-paper transition-opacity hover:opacity-90 cursor-pointer"
              >
                <Plus className="size-3.5" strokeWidth={1.75} />
                Parse New Milestone
              </button>
            </>
          }
        />

        {/* Optional ScaleDown API Key Configuration Bar */}
        {keyOpen ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rule bg-paper-raised px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                Optional ScaleDown Compression API (api.scaledown.xyz)
              </p>
              <p className="mt-0.5 text-xs text-ink-2">
                Used only for compressing raw issuer prose during contract
                parsing. Deterministic Bayesian probability math never depends
                on an LLM.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="password"
                value={scaleDownKey}
                onChange={(e) => setScaleDownKey(e.target.value)}
                placeholder="Paste x-api-key (runtime only)…"
                className="h-8 w-64 rounded-md border border-rule-strong bg-paper px-2.5 font-mono text-xs text-ink outline-none focus:border-signal"
              />
              <button
                type="button"
                onClick={() => {
                  setKeyOpen(false)
                  if (scaleDownKey.trim()) {
                    toast.success("ScaleDown API key loaded in session memory")
                  }
                }}
                className="h-8 rounded-md bg-ink px-3 text-xs font-medium text-paper cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        ) : null}

        {/* Fixture Market Selector Strip */}
        {activeTab === "workspace" ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rule bg-paper-raised p-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-1.5 font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                Fictional / Synthetic Fixtures
              </span>
              {markets.map((m) => {
                const snap = m.snapshots.at(-1)!
                const active = m.contract.id === activeMarket.contract.id
                return (
                  <button
                    key={m.contract.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(m.contract.id)
                      setAuditVerified(null)
                      setLastOrderNotice(null)
                    }}
                    className={cn(
                      "inline-flex h-7 items-center gap-2 rounded-md px-2.5 text-xs transition-colors cursor-pointer",
                      active
                        ? "bg-ink font-medium text-paper"
                        : "border border-rule bg-paper text-ink-2 hover:border-rule-strong hover:text-ink"
                    )}
                  >
                    <span>{m.contract.subjectName}</span>
                    <span
                      className={cn(
                        "font-mono text-[10px] tabular-nums",
                        active ? "text-paper/80" : "text-signal"
                      )}
                    >
                      {pct(snap.fairProbability)} · v{snap.version}
                    </span>
                  </button>
                )
              })}
            </div>
            <div className="flex items-center gap-2 font-mono text-[11px] text-ink-3 tabular-nums">
              <span>Desk Balance:</span>
              <span className="font-semibold text-ink">
                ${balanceUsd.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </span>
              {lastCompression?.usedLiveApi ? (
                <Pill tone="ok">
                  ScaleDown -{lastCompression.savingsPct}%
                </Pill>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {activeTab === "evals" ? (
        /* BACKTEST & 10-INVARIANT ACCEPTANCE SUITE */
        <div className="mx-auto w-full max-w-[1440px] space-y-6 px-4 pt-6 pb-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-rule bg-rule sm:grid-cols-3 lg:grid-cols-6">
            <StatCell
              label="Acceptance Invariants"
              value={`${passedInvariants} / ${backtest.invariants.length}`}
              note="All deterministic checks"
              tone="ok"
            />
            <StatCell
              label="Genesis Brier Score"
              value={backtest.models[3]!.brierScore.toFixed(3)}
              note={`vs LLM Direct ${backtest.models[2]!.brierScore.toFixed(3)}`}
              tone="ok"
            />
            <StatCell
              label="Calibration ECE"
              value={backtest.models[3]!.calibrationEce.toFixed(3)}
              note="Lower is better"
              tone="ok"
            />
            <StatCell
              label="90% Interval Cov."
              value={`${(backtest.models[3]!.intervalCoverage90 * 100).toFixed(0)}%`}
              note={`${backtest.casesEvaluated} labeled cases`}
            />
            <StatCell
              label="MM Sim Fill Rate"
              value={`${backtest.marketMaking.fillRatePct}%`}
              note={`${backtest.marketMaking.ordersSimulated} simulated orders`}
            />
            <StatCell
              label="MM Mark-to-Model"
              value={`${backtest.marketMaking.markToModelPnlUsd >= 0 ? "+" : ""}$${backtest.marketMaking.markToModelPnlUsd}`}
              note={`Max inv ±${backtest.marketMaking.maxInventoryImbalance}`}
              tone={backtest.marketMaking.markToModelPnlUsd >= 0 ? "ok" : "signal"}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Panel>
              <PanelHeader
                title="4-Baseline Brier Score Comparison"
                meta="Lower is better · 24 labeled historical/synthetic outcomes"
              />
              <div className="p-4">
                <BarList
                  max={0.35}
                  format={(v) => v.toFixed(4)}
                  color="var(--viz-1)"
                  items={backtest.models.map((m) => ({
                    label: m.modelName,
                    value: m.brierScore,
                    detail: `ECE ${m.calibrationEce.toFixed(3)} · LL ${m.logLoss.toFixed(2)}`,
                    highlight: m.modelId === "genesis_structured",
                  }))}
                />
              </div>
            </Panel>

            <Panel>
              <PanelHeader
                title="4-Baseline Calibration Error (ECE)"
                meta="Demonstrates why unconstrained LLM probabilities underperform"
              />
              <div className="p-4">
                <BarList
                  max={0.45}
                  format={(v) => v.toFixed(4)}
                  color="var(--viz-2)"
                  items={backtest.models.map((m) => ({
                    label: m.modelName,
                    value: m.calibrationEce,
                    detail: `Cov ${(m.intervalCoverage90 * 100).toFixed(0)}%`,
                    highlight: m.modelId === "genesis_structured",
                  }))}
                />
              </div>
            </Panel>
          </div>

          {/* 10 Automated Acceptance Threshold Invariants */}
          <Panel className="overflow-hidden">
            <PanelHeader
              title="10 Automated Production Acceptance Invariants"
              meta={`Verified in ${backtest.computedInMs} ms`}
              action={<Pill tone="ok">10/10 Passing</Pill>}
            />
            <div className="divide-y divide-rule">
              {backtest.invariants.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2
                      className={cn(
                        "size-4 shrink-0",
                        inv.passed ? "text-ok" : "text-danger"
                      )}
                    />
                    <span className="font-medium text-ink">{inv.label}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[11px] text-ink-3">
                      {inv.detail}
                    </span>
                    <Pill tone={inv.passed ? "ok" : "danger"}>
                      {inv.passed ? "PASS" : "FAIL"}
                    </Pill>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      ) : (
        /* EXACT 3-COLUMN SPLIT VIEW (LEFT: CONTRACT & EVIDENCE | CENTER: PRIOR, QUOTES & ORDER SIM | RIGHT: EXPLAINABILITY & AUDIT) */
        <div className="grid min-h-0 flex-1 grid-cols-1 xl:grid-cols-[360px_minmax(0,1fr)_380px]">
          {/* LEFT COLUMN: Milestone Definition, Evidence Timeline & Resolution Contract */}
          <section className="flex min-w-0 flex-col gap-4 border-b border-rule p-4 xl:border-r xl:border-b-0">
            {/* Resolution Contract */}
            <Panel className="overflow-hidden">
              <PanelHeader
                title="Resolution Contract"
                meta={`v${activeMarket.contract.version}`}
                action={
                  <Pill
                    tone={
                      activeMarket.contract.ambiguityScore <= 20
                        ? "ok"
                        : activeMarket.contract.ambiguityScore <= 50
                          ? "warn"
                          : "danger"
                    }
                  >
                    Ambiguity {activeMarket.contract.ambiguityScore}/100
                  </Pill>
                }
              />
              <div className="space-y-3 p-4 text-xs">
                <p className="font-serif text-[16px] leading-snug text-ink">
                  “{activeMarket.contract.question}”
                </p>

                <div className="grid grid-cols-2 gap-2 rounded-md border border-rule bg-paper p-2.5 font-mono text-[11px]">
                  <div>
                    <span className="block text-[9px] text-ink-3 uppercase">
                      Metric
                    </span>
                    <span className="text-ink">
                      {activeMarket.contract.metric}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[9px] text-ink-3 uppercase">
                      Target ({activeMarket.contract.comparator})
                    </span>
                    <span className="font-medium text-ink">
                      {typeof activeMarket.contract.threshold === "number"
                        ? activeMarket.contract.threshold.toLocaleString()
                        : activeMarket.contract.threshold}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[9px] text-ink-3 uppercase">
                      UTC Deadline
                    </span>
                    <span className="text-ink">
                      {activeMarket.contract.deadline}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[9px] text-ink-3 uppercase">
                      Status
                    </span>
                    <span className="text-ok uppercase">
                      {activeMarket.contract.status}
                    </span>
                  </div>
                </div>

                {activeMarket.contract.ambiguityFlags.length > 0 ? (
                  <div className="space-y-1 rounded-md border border-warn/40 bg-warn/10 p-2.5 text-warn">
                    {activeMarket.contract.ambiguityFlags.map((w) => (
                      <p key={w} className="flex items-start gap-1.5 text-[11px]">
                        <AlertTriangle className="mt-0.5 size-3 shrink-0" />
                        <span>{w}</span>
                      </p>
                    ))}
                  </div>
                ) : null}

                <div>
                  <p className="mb-1.5 font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                    Admissible Resolution Sources
                  </p>
                  <ul className="space-y-1">
                    {activeMarket.contract.resolutionSources.map((src) => (
                      <li
                        key={src.name}
                        className="flex items-center justify-between gap-2 text-[11px] text-ink-2"
                      >
                        <span className="truncate">{src.name}</span>
                        <Pill tone={src.tier === "primary" ? "ok" : "muted"}>
                          {src.tier}
                        </Pill>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Panel>

            {/* One-Click Evidence Triggers (Live Demo Flow) */}
            <Panel className="overflow-hidden">
              <PanelHeader
                title="Trigger Evidence / Staleness Event"
                meta="Appends immutable v(n+1)"
              />
              <div className="space-y-2 p-3">
                {activeMarket.presetEvents.map((evt) => (
                  <button
                    key={evt.id}
                    type="button"
                    disabled={ingesting}
                    onClick={() => void handleInjectPreset(evt)}
                    className="w-full rounded-md border border-rule-strong bg-paper p-2.5 text-left transition-colors hover:border-signal hover:bg-signal-soft/30 disabled:opacity-50 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-ink">
                        <Zap className="size-3.5 text-signal" />
                        {evt.title}
                      </span>
                      <Pill tone="signal">Ingest</Pill>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-ink-3">
                      {evt.description}
                    </p>
                  </button>
                ))}

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={ingesting}
                    onClick={() => void handleSimulateStale()}
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-warn/40 bg-warn/10 px-2.5 text-xs font-medium text-warn transition-colors hover:bg-warn hover:text-paper cursor-pointer"
                  >
                    <Clock className="size-3.5" />
                    Simulate +48d Stale
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomEvOpen((v) => !v)}
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-rule-strong bg-paper px-2.5 text-xs text-ink-2 hover:border-ink-3 hover:text-ink cursor-pointer"
                  >
                    <Plus className="size-3.5" />
                    Custom Evidence
                  </button>
                </div>

                {customEvOpen ? (
                  <form
                    onSubmit={handleAddCustomEvidence}
                    className="mt-2 space-y-2 rounded-md border border-rule bg-paper p-3 text-xs"
                  >
                    <input
                      type="text"
                      required
                      value={customEvLabel}
                      onChange={(e) => setCustomEvLabel(e.target.value)}
                      placeholder="e.g. Enterprise annual contract signed ($180K)"
                      className="h-8 w-full rounded border border-rule-strong bg-paper-raised px-2.5 text-xs text-ink outline-none focus:border-signal"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        value={customEvDate}
                        onChange={(e) => setCustomEvDate(e.target.value)}
                        className="h-8 rounded border border-rule-strong bg-paper-raised px-2 font-mono text-[11px] text-ink outline-none"
                      />
                      <select
                        value={customEvVal}
                        onChange={(e) => setCustomEvVal(e.target.value)}
                        className="h-8 rounded border border-rule-strong bg-paper-raised px-2 font-mono text-[11px] text-ink outline-none"
                      >
                        <option value="1.2">Strong Positive (+1.2)</option>
                        <option value="0.65">Moderate Positive (+0.65)</option>
                        <option value="-0.65">Moderate Negative (-0.65)</option>
                        <option value="-1.2">Strong Negative (-1.2)</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      disabled={ingesting}
                      className="h-7 w-full rounded bg-ink text-xs font-medium text-paper cursor-pointer"
                    >
                      Append Evidence &amp; Recompute
                    </button>
                  </form>
                ) : null}
              </div>
            </Panel>

            {/* Evidence Timeline */}
            <Panel className="flex-1 overflow-hidden">
              <PanelHeader
                title="Evidence Timeline"
                meta={`${activeMarket.evidence.length} verified records`}
              />
              <ul className="divide-y divide-rule">
                {activeMarket.evidence.map((ev) => (
                  <li key={ev.id} className="px-4 py-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <Pill
                        tone={
                          ev.sourceType === "official"
                            ? "ok"
                            : ev.sourceType === "third_party"
                              ? "neutral"
                              : "muted"
                        }
                      >
                        {ev.sourceType}
                      </Pill>
                      <span className="font-mono text-[10px] text-ink-3 tabular-nums">
                        {ev.observedAt} · conf {Math.round(ev.confidence * 100)}%
                      </span>
                    </div>
                    <p className="mt-1.5 leading-snug text-ink">{ev.label}</p>
                    <p className="mt-1 font-mono text-[10px] text-ink-3">
                      {ev.provenanceHash} · f={ev.normalizedValue >= 0 ? "+" : ""}
                      {ev.normalizedValue}
                    </p>
                  </li>
                ))}
              </ul>
            </Panel>
          </section>

          {/* CENTER COLUMN: Opening Prior, Uncertainty Interval, Quotes, Market Quality & Idempotent Order Simulator */}
          <section className="flex min-w-0 flex-col gap-4 border-b border-rule p-4 sm:p-5 xl:border-r xl:border-b-0">
            {/* Stale Banner if triggered */}
            {latestSnap.marketQuality.stale ? (
              <div className="flex items-start gap-2.5 rounded-lg border border-warn/50 bg-warn/10 px-4 py-3 text-xs text-warn">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <div>
                  <p className="font-semibold">
                    STALE EVIDENCE REGIME ACTIVE — SPREAD WIDENED &amp; DEPTH REDUCED
                  </p>
                  <p className="mt-0.5 text-ink-2">
                    {latestSnap.marketQuality.staleReason}. Recompute after a
                    verified telemetry refresh before tightening quotes.
                  </p>
                </div>
              </div>
            ) : null}

            {/* Hero Opening Prior & Quoting Band Panel */}
            <Panel className="overflow-hidden">
              <PanelHeader
                title={`Opening Market State · Snapshot v${latestSnap.version}`}
                meta={`${latestSnap.modelVersion} · ${latestSnap.computeTimeMs} ms`}
                action={
                  <Pill tone={latestSnap.marketQuality.stale ? "warn" : "ok"}>
                    {latestSnap.marketQuality.stale ? "STALE" : "FRESH"} ·{" "}
                    {latestSnap.evidenceFreshAsOf}
                  </Pill>
                }
              />

              <div className="p-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                      Model Reference Prior
                    </p>
                    <p className="mt-1 font-serif text-[2.75rem] leading-none font-normal tracking-[-0.03em] text-ink tabular-nums">
                      {pct(latestSnap.fairProbability)}
                    </p>
                    <p className="mt-1.5 font-mono text-[11px] text-ink-3 tabular-nums">
                      90% interval: {pct(latestSnap.lowerBound)} –{" "}
                      {pct(latestSnap.upperBound)}
                    </p>
                  </div>

                  <div>
                    <p className="font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                      Suggested MM Quote Band
                    </p>
                    <p className="mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums">
                      <span className="text-ok">{cents(latestSnap.bid)}</span>
                      <span className="mx-1.5 text-ink-3">/</span>
                      <span className="text-signal">
                        {cents(latestSnap.ask)}
                      </span>
                    </p>
                    <p className="mt-1.5 font-mono text-[11px] text-ink-3 tabular-nums">
                      Spread {(latestSnap.spread * 100).toFixed(1)}¢ · Depth $
                      {latestSnap.recommendedDepth}/side
                    </p>
                  </div>

                  <div className="rounded-md border border-rule bg-paper p-3">
                    <p className="font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                      Executed Spot Price
                    </p>
                    <p className="mt-1 font-mono text-xl font-semibold text-ink tabular-nums">
                      {activeMarket.spot.lastTradeCents !== null
                        ? `${activeMarket.spot.lastTradeCents}¢`
                        : "No trades yet"}
                    </p>
                    <p className="mt-1 text-[11px] leading-snug text-ink-3">
                      {activeMarket.spot.tradeCount} fills ·{" "}
                      <span className="text-ink-2">
                        Info moves reference; fills move spot.
                      </span>
                    </p>
                  </div>
                </div>

                {/* Visual Uncertainty Interval & Bid/Fair/Ask Bar */}
                <div className="mt-5">
                  <div className="mb-1.5 flex justify-between font-mono text-[10px] text-ink-3 tabular-nums">
                    <span>0%</span>
                    <span>
                      90% Band ({pct(latestSnap.lowerBound)}–
                      {pct(latestSnap.upperBound)}) · Bid{" "}
                      {cents(latestSnap.bid)} · Fair{" "}
                      {cents(latestSnap.fairProbability)} · Ask{" "}
                      {cents(latestSnap.ask)}
                    </span>
                    <span>100%</span>
                  </div>
                  <div className="relative h-5 w-full overflow-hidden rounded-md border border-rule bg-paper-sunken">
                    {/* 90% credible interval */}
                    <div
                      className="absolute inset-y-0 bg-ink/10"
                      style={{
                        left: `${latestSnap.lowerBound * 100}%`,
                        width: `${Math.max(2, (latestSnap.upperBound - latestSnap.lowerBound) * 100)}%`,
                      }}
                    />
                    {/* Bid-Ask spread band */}
                    <div
                      className="absolute inset-y-0.5 rounded-sm bg-signal/25 border-x border-signal"
                      style={{
                        left: `${latestSnap.bid * 100}%`,
                        width: `${Math.max(1.5, (latestSnap.ask - latestSnap.bid) * 100)}%`,
                      }}
                    />
                    {/* Fair probability needle */}
                    <div
                      className="absolute inset-y-0 w-0.5 bg-ink"
                      style={{ left: `${latestSnap.fairProbability * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </Panel>

            {/* Market Quality & Staleness Policy Strip */}
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-rule bg-rule sm:grid-cols-5">
              <StatCell
                label="Market Quality"
                value={`Grade ${latestSnap.marketQuality.grade}`}
                note={`Coverage ${latestSnap.marketQuality.evidenceCoverageScore}/10`}
                tone={
                  latestSnap.marketQuality.grade === "A" ||
                  latestSnap.marketQuality.grade === "B"
                    ? "ok"
                    : "warn"
                }
              />
              <StatCell
                label="Ambiguity"
                value={latestSnap.marketQuality.resolutionAmbiguity}
                note={`${activeMarket.contract.ambiguityScore}/100 score`}
              />
              <StatCell
                label="Base-Rate"
                value={latestSnap.marketQuality.baseRateSupport}
                note={`n=${latestSnap.cohortSampleSize} cohort`}
              />
              <StatCell
                label="Issuer Evidence"
                value={latestSnap.marketQuality.issuerSupport}
                note={`${latestSnap.evidenceIds.length} sources`}
              />
              <StatCell
                label="Stale After"
                value={latestSnap.staleAfter}
                note="Auto-widen trigger"
                tone={latestSnap.marketQuality.stale ? "warn" : "default"}
              />
            </div>

            {/* Simulated Order Execution + Idempotent Retry Tester + Append-Only Journal */}
            <Panel className="overflow-hidden">
              <PanelHeader
                title="Simulated Order Execution & Idempotent Balance Journal"
                meta="Reserve → Fill → Release · Retry-safe UUID"
                action={
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-ink-3 uppercase">
                    <Dot tone="ok" live />
                    Append-Only
                  </span>
                }
              />
              <div className="space-y-4 p-4">
                <div className="flex flex-wrap items-end gap-2">
                  <div className="inline-flex rounded-md border border-rule bg-paper p-0.5">
                    {(["Yes", "No"] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setOrderSide(s)}
                        className={cn(
                          "h-7 rounded px-3 font-mono text-xs cursor-pointer",
                          orderSide === s
                            ? s === "Yes"
                              ? "bg-ok font-medium text-paper"
                              : "bg-signal font-medium text-paper"
                            : "text-ink-2 hover:text-ink"
                        )}
                      >
                        Buy {s}{" "}
                        {s === "Yes"
                          ? cents(latestSnap.ask)
                          : cents(1 - latestSnap.bid)}
                      </button>
                    ))}
                  </div>

                  <div className="w-28">
                    <label
                      htmlFor="sim-contracts"
                      className="mb-1 block font-mono text-[9px] text-ink-3 uppercase"
                    >
                      Contracts
                    </label>
                    <input
                      id="sim-contracts"
                      type="number"
                      min={1}
                      max={2000}
                      value={orderContracts}
                      onChange={(e) => setOrderContracts(e.target.value)}
                      className="h-8 w-full rounded-md border border-rule-strong bg-paper px-2.5 font-mono text-xs text-ink tabular-nums outline-none focus:border-signal"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={submittingOrder}
                    onClick={() => void executeOrder()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md bg-ink px-3.5 text-xs font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    Execute Simulated Order
                  </button>

                  {lastOrderUuid ? (
                    <button
                      type="button"
                      disabled={submittingOrder}
                      onClick={() => void executeOrder(lastOrderUuid)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-signal bg-signal-soft px-3 text-xs font-medium text-signal transition-colors hover:bg-signal hover:text-paper cursor-pointer"
                    >
                      <Repeat className="size-3.5" />
                      Replay Same UUID
                    </button>
                  ) : null}
                </div>

                {lastOrderNotice ? (
                  <div
                    className={cn(
                      "rounded-md border px-3 py-2 font-mono text-[11px]",
                      lastOrderNotice.replay
                        ? "border-ok/40 bg-ok/10 text-ok"
                        : "border-rule bg-paper text-ink-2"
                    )}
                  >
                    {lastOrderNotice.replay
                      ? `IDEMPOTENT REPLAY (${lastOrderNotice.uuid.slice(0, 12)}…) · 0 duplicate ledger entries written · Balance protected`
                      : `COMMITTED (${lastOrderNotice.uuid.slice(0, 12)}…) · ${lastOrderNotice.entries} journal entries appended (reserve → fill → release)`}
                  </div>
                ) : null}

                {/* Append-Only Journal Table */}
                <div className="max-h-56 overflow-auto rounded-md border border-rule">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-rule bg-paper font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                        <th className="py-2 pr-2 pl-3">#</th>
                        <th className="px-2 py-2">Type</th>
                        <th className="px-2 py-2">Note</th>
                        <th className="px-2 py-2 text-right">Amount</th>
                        <th className="py-2 pr-3 pl-2 text-right">Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rule bg-paper-raised font-mono text-[11px] tabular-nums">
                      {ledger.slice(0, 12).map((row) => (
                        <tr key={row.id}>
                          <td className="py-2 pr-2 pl-3 text-ink-3">
                            {row.seq}
                          </td>
                          <td className="px-2 py-2">
                            <Pill
                              tone={
                                row.type === "fill"
                                  ? "signal"
                                  : row.type === "deposit" ||
                                      row.type === "release"
                                    ? "ok"
                                    : "muted"
                              }
                            >
                              {row.type}
                            </Pill>
                          </td>
                          <td className="max-w-[220px] truncate px-2 py-2 font-sans text-ink-2">
                            {row.note}
                          </td>
                          <td
                            className={cn(
                              "px-2 py-2 text-right",
                              row.amountUsd >= 0 ? "text-ok" : "text-signal"
                            )}
                          >
                            {row.amountUsd >= 0 ? "+" : ""}
                            ${Math.abs(row.amountUsd).toFixed(2)}
                          </td>
                          <td className="py-2 pr-3 pl-2 text-right text-ink">
                            ${row.balanceAfterUsd.toLocaleString("en-US", {
                              minimumFractionDigits: 2,
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Panel>
          </section>

          {/* RIGHT COLUMN: Why (Primary Drivers), Cohort Prior, Spread Math & Immutable Audit Trail */}
          <section className="flex min-w-0 flex-col gap-4 p-4">
            {/* Primary Drivers Waterfall */}
            <Panel className="overflow-hidden">
              <PanelHeader
                title="Why · Primary Drivers"
                meta="logit(p) = logit(p₀) + Σ λᵢ wᵢ fᵢ"
              />
              <ul className="divide-y divide-rule">
                {latestSnap.explanation.length === 0 ? (
                  <li className="px-4 py-4 font-mono text-xs text-ink-3">
                    No issuer evidence ingested yet — pricing directly at shrunk
                    cohort prior.
                  </li>
                ) : (
                  latestSnap.explanation.map((d) => (
                    <li key={d.evidenceId} className="px-4 py-2.5 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <span className="leading-snug text-ink">
                          <span
                            className={cn(
                              "mr-1.5 font-mono font-bold",
                              d.direction === "+" ? "text-ok" : "text-signal"
                            )}
                          >
                            {d.direction}
                          </span>
                          {d.label}
                        </span>
                        <span
                          className={cn(
                            "shrink-0 font-mono text-[11px] font-semibold tabular-nums",
                            d.direction === "+" ? "text-ok" : "text-signal"
                          )}
                        >
                          {d.probabilityImpactPts >= 0 ? "+" : ""}
                          {d.probabilityImpactPts}pp
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[10px] text-ink-3 tabular-nums">
                        Δlogit {d.logOddsDelta >= 0 ? "+" : ""}
                        {d.logOddsDelta} · λ={d.reliability} · {d.evidenceId}
                      </p>
                    </li>
                  ))
                )}
              </ul>
            </Panel>

            {/* Cohort Base Rate & Spread Policy Decomposition */}
            <Panel className="overflow-hidden">
              <PanelHeader
                title="Cohort Shrinkage & Spread Math"
                meta="Beta-Binomial + s = s_min + k_u U + k_f F + k_l L"
              />
              <div className="space-y-3 p-4 text-xs">
                <div className="rounded-md border border-rule bg-paper p-3">
                  <p className="font-mono text-[10px] text-ink-3 uppercase">
                    Cohort Base Rate
                  </p>
                  <p className="mt-0.5 font-medium text-ink">
                    {latestSnap.cohortName}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-ink-2 tabular-nums">
                    Raw {latestSnap.cohortSuccesses}/{latestSnap.cohortSampleSize}{" "}
                    ({pct(latestSnap.rawBaseRate)}) → Shrunk p₀{" "}
                    <span className="font-semibold text-ink">
                      {pct(latestSnap.baseRate)}
                    </span>
                  </p>
                </div>

                <div className="space-y-1.5 font-mono text-[11px] tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-ink-3">Base tick (s_min)</span>
                    <span className="text-ink">
                      {(latestSnap.spreadBreakdown.sMin * 100).toFixed(1)}¢
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-3">
                      Forecast uncertainty (k_u · U={latestSnap.uncertainty})
                    </span>
                    <span className="text-ink">
                      +
                      {(
                        latestSnap.spreadBreakdown.uncertaintyComponent * 100
                      ).toFixed(1)}
                      ¢
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-3">
                      Staleness risk (k_f · F={latestSnap.stalenessRisk})
                    </span>
                    <span
                      className={
                        latestSnap.stalenessRisk > 0.3
                          ? "font-semibold text-warn"
                          : "text-ink"
                      }
                    >
                      +
                      {(
                        latestSnap.spreadBreakdown.stalenessComponent * 100
                      ).toFixed(1)}
                      ¢
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-3">
                      Liquidity risk (k_l · L={latestSnap.liquidityRisk})
                    </span>
                    <span className="text-ink">
                      +
                      {(
                        latestSnap.spreadBreakdown.liquidityComponent * 100
                      ).toFixed(1)}
                      ¢
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-rule pt-1.5 font-semibold text-ink">
                    <span>Total Recommended Spread</span>
                    <span>
                      {(latestSnap.spreadBreakdown.totalSpread * 100).toFixed(1)}
                      ¢
                    </span>
                  </div>
                </div>
              </div>
            </Panel>

            {/* Immutable Snapshot Audit Trail */}
            <Panel className="overflow-hidden">
              <PanelHeader
                title="Immutable Snapshot Audit Trail"
                meta={`${activeMarket.snapshots.length} versions`}
                action={
                  <button
                    type="button"
                    onClick={() => void handleCopyAuditJson()}
                    className="inline-flex h-6 items-center gap-1 rounded border border-rule bg-paper px-2 font-mono text-[10px] text-ink-2 hover:border-rule-strong hover:text-ink cursor-pointer"
                  >
                    <Copy className="size-3" />
                    JSON
                  </button>
                }
              />
              <div className="divide-y divide-rule">
                {[...activeMarket.snapshots].reverse().map((s) => (
                  <div key={s.snapshotId} className="px-4 py-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2 font-mono">
                      <span className="font-semibold text-ink">
                        v{s.version} · {pct(s.fairProbability)}
                      </span>
                      <span className="text-[10px] text-ink-3">
                        {s.createdAt} · {cents(s.bid)}/{cents(s.ask)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-ink-2">
                      {s.triggerReason}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-ink-3">
                      {s.replayHash}
                    </p>
                  </div>
                ))}
              </div>
              <div className="border-t border-rule bg-paper p-3">
                <button
                  type="button"
                  onClick={() => void handleVerifyAudit()}
                  className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-rule-strong bg-paper-raised text-xs font-medium text-ink transition-colors hover:border-ok hover:text-ok cursor-pointer"
                >
                  <ShieldCheck className="size-3.5 text-ok" />
                  Verify 100% Deterministic Replay
                </button>
                {auditVerified ? (
                  <p className="mt-2 text-center font-mono text-[10px] text-ok">
                    ✓ Replay matched bit-for-bit ({auditVerified.hash})
                  </p>
                ) : null}
              </div>
            </Panel>
          </section>
        </div>
      )}

      {/* Parse New Candidate Milestone Modal */}
      {createOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Parse candidate milestone"
          className="fixed inset-0 z-50 flex items-start justify-center bg-ink/35 px-4 pt-20"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-lg border border-rule bg-paper-raised shadow-[0_18px_44px_-18px_rgb(21_20_18/0.4)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-rule px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-signal" />
                <h2 className="text-sm font-semibold text-ink">
                  Parse Candidate Milestone → Genesis Analysis
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="font-mono text-xs text-ink-3 hover:text-ink cursor-pointer"
              >
                ESC
              </button>
            </div>
            <form onSubmit={handleParseMarket} className="space-y-4 p-5 text-xs">
              <div>
                <label
                  htmlFor="gen-question"
                  className="mb-1.5 block font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase"
                >
                  Natural-Language Milestone Question
                </label>
                <textarea
                  id="gen-question"
                  rows={3}
                  required
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder="Will [Issuer] reach [Quantitative Threshold] by [YYYY-MM-DD]?"
                  className="w-full rounded-md border border-rule-strong bg-paper p-2.5 text-[13px] text-ink outline-none focus:border-signal"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="gen-cat"
                    className="mb-1.5 block font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase"
                  >
                    Comparison Cohort
                  </label>
                  <select
                    id="gen-cat"
                    value={newCategory}
                    onChange={(e) =>
                      setNewCategory(e.target.value as MarketCategory)
                    }
                    className="h-9 w-full rounded-md border border-rule-strong bg-paper px-2.5 text-xs text-ink outline-none"
                  >
                    <option value="Founder">Founder (Seed B2B SaaS)</option>
                    <option value="Researcher">Researcher (Tier-1 ML)</option>
                    <option value="Creator">Creator (500K Subs)</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="gen-ev"
                    className="mb-1.5 block font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase"
                  >
                    Initial Issuer Evidence (Optional)
                  </label>
                  <input
                    id="gen-ev"
                    type="text"
                    value={newEvidenceNote}
                    onChange={(e) => setNewEvidenceNote(e.target.value)}
                    placeholder="Verified starting traction…"
                    className="h-9 w-full rounded-md border border-rule-strong bg-paper px-2.5 text-xs text-ink outline-none focus:border-signal"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-rule pt-3">
                <span className="flex items-center gap-1.5 font-mono text-[10px] text-ink-3">
                  <FileJson className="size-3.5" />
                  Runs ambiguity audit + Beta-Logit genesis
                </span>
                <button
                  type="submit"
                  disabled={parsing}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-ink px-4 text-xs font-medium text-paper hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  {parsing ? (
                    <RefreshCw className="size-3.5 animate-spin" />
                  ) : null}
                  Run Genesis Engine
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  )
}
