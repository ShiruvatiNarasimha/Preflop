"use client"

import * as React from "react"
import {
  Check,
  CheckCircle2,
  FileCheck2,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react"
import { Slider } from "@workspace/ui/components/slider"
import { cn } from "@workspace/ui/lib/utils"
import { CovenantProjectionChart } from "./charts"
import { formatCurrency } from "./market-catalog"
import {
  PageBody,
  PageHeader,
  Panel,
  PanelHeader,
  Pill,
  StatCell,
} from "./primitives"
import { usePreflop } from "./store"

const ELIGIBILITY_GATES = [
  "≥5 years of documented income history (W-2, 1099, K-1, or brokerage)",
  "≥$250,000 cumulative lifetime Total Economic Benefit (TEB)",
  "Willing to share annual tax attestations with Preflop",
  "Willing to grant read-only cap-table verification (Carta / Pulley / AngelList) where applicable",
  "No active Chapter 7 or Chapter 13 bankruptcy proceedings",
  "No current fraud or financial-crime indictments or convictions",
  "US person or US tax nexus (Phase A launch scope)",
] as const

const REVIEW_PIPELINE = [
  "Application",
  "Automated screening",
  "Data audit",
  "Counsel review",
  "Reference price",
  "Pre-trading lockup",
] as const

const SIGNAL_SLIDER_CLASS =
  "[&_[data-slot=slider-track]]:h-1.5 [&_[data-slot=slider-track]]:bg-paper-sunken [&_[data-slot=slider-range]]:bg-signal [&_[data-slot=slider-thumb]]:size-4 [&_[data-slot=slider-thumb]]:border-2 [&_[data-slot=slider-thumb]]:border-signal [&_[data-slot=slider-thumb]]:bg-paper-raised cursor-pointer"

export function RaiseStudio() {
  const { user, drafts, saveDraft } = usePreflop()

  const [mode, setMode] = React.useState<"covenant" | "direct">("covenant")

  // Covenant Modeler State
  const [builderName, setBuilderName] = React.useState(user.name || "")
  const [projectTitle, setProjectTitle] = React.useState("")
  const [raiseAmount, setRaiseAmount] = React.useState(100_000)
  const [incomeSharePct, setIncomeSharePct] = React.useState(5)
  const [termYears, setTermYears] = React.useState(7)
  const [conversionUnitsPct, setConversionUnitsPct] = React.useState(2)
  const [charterAgreed, setCharterAgreed] = React.useState(true)

  // Direct Listing State
  const [checkedGates, setCheckedGates] = React.useState<boolean[]>(() =>
    ELIGIBILITY_GATES.map((_, i) => i < 4)
  )
  const [ticker, setTicker] = React.useState("RAGH")
  const [directFloatPct, setDirectFloatPct] = React.useState(6)
  const [annualTebUsd, setAnnualTebUsd] = React.useState(320_000)

  // Derived Covenant Math
  const annualPaybackThreshold = Math.round(
    raiseAmount / Math.max(0.01, (incomeSharePct / 100) * termYears)
  )
  const reservedUnits = Math.round(conversionUnitsPct / 0.0025)
  const maxActiveCommitPct = Math.min(25, incomeSharePct + conversionUnitsPct)
  const retainedPct = Number((100 - maxActiveCommitPct).toFixed(1))

  // Derived Direct Listing Math
  const passedGatesCount = checkedGates.filter(Boolean).length
  const allGatesPassed = passedGatesCount === ELIGIBILITY_GATES.length
  const directUnitsToList = Math.round(directFloatPct / 0.0025)
  const impliedUnitPrice = Number((annualTebUsd * 8.5 * 0.000025).toFixed(2))
  const estDirectProceeds = Math.round(directUnitsToList * impliedUnitPrice)

  const toggleGate = (index: number) => {
    setCheckedGates((prev) => prev.map((v, i) => (i === index ? !v : v)))
  }

  const handleSaveCovenant = (e: React.FormEvent) => {
    e.preventDefault()
    if (!charterAgreed) return
    saveDraft({
      mode: "covenant",
      builderName: builderName.trim() || "Founder Draft",
      projectTitle:
        projectTitle.trim() || "Human Capital Covenant Financing Model",
      raiseAmount,
      incomeSharePct,
      termYears,
      conversionUnitsPct,
      retainedPct,
    })
  }

  const handleSaveDirect = (e: React.FormEvent) => {
    e.preventDefault()
    if (!allGatesPassed || !charterAgreed) return
    saveDraft({
      mode: "direct",
      builderName: builderName.trim() || "Direct Listing Draft",
      projectTitle: `Direct Listing ($${ticker.toUpperCase() || "PREF"})`,
      ticker: ticker.toUpperCase() || "PREF",
      raiseAmount: estDirectProceeds,
      retainedPct: Number((100 - directFloatPct).toFixed(1)),
    })
  }

  return (
    <PageBody>
      <PageHeader
        eyebrow="Primary Issuance Studio · Hard ≤25% Charter Cap"
        title="Raise or Direct List"
        description="Model a finite Covenant raise against your future potential or verify Direct Listing eligibility for perpetual Trajectory Units. Private browser preview — nothing is published."
        actions={
          <div className="inline-flex rounded-md border border-rule bg-paper-raised p-0.5">
            <button
              type="button"
              onClick={() => setMode("covenant")}
              className={cn(
                "h-7 rounded px-3 text-xs transition-colors cursor-pointer",
                mode === "covenant"
                  ? "bg-ink font-medium text-paper"
                  : "text-ink-2 hover:text-ink"
              )}
            >
              Raise (Covenant)
            </button>
            <button
              type="button"
              onClick={() => setMode("direct")}
              className={cn(
                "h-7 rounded px-3 text-xs transition-colors cursor-pointer",
                mode === "direct"
                  ? "bg-ink font-medium text-paper"
                  : "text-ink-2 hover:text-ink"
              )}
            >
              Direct List
            </button>
          </div>
        }
      />

      {/* Top Hairline KPI Strip */}
      {mode === "covenant" ? (
        <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-rule bg-rule sm:grid-cols-4">
          <StatCell
            label="Target Raise"
            value={formatCurrency(raiseAmount, 0)}
            note={`${incomeSharePct}% TEB × ${termYears} yrs`}
            tone="signal"
          />
          <StatCell
            label="Breakeven Annual TEB"
            value={formatCurrency(annualPaybackThreshold, 0)}
            note="1.0x principal payback threshold"
          />
          <StatCell
            label="Retained Upside"
            value={`${retainedPct}%`}
            note={`Committed ${maxActiveCommitPct}% / 25% max`}
            tone="ok"
          />
          <StatCell
            label="Reserved Units"
            value={reservedUnits.toLocaleString()}
            note={`${conversionUnitsPct}% conversion reserve`}
          />
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-rule bg-rule sm:grid-cols-4">
          <StatCell
            label="Eligibility Gates"
            value={`${passedGatesCount} / ${ELIGIBILITY_GATES.length}`}
            note={allGatesPassed ? "Ready for screening" : "Complete all 7 gates"}
            tone={allGatesPassed ? "ok" : "warn"}
          />
          <StatCell
            label="Implied Unit Price"
            value={formatCurrency(impliedUnitPrice)}
            note={`Ticker $${ticker.toUpperCase() || "PREF"}`}
            tone="signal"
          />
          <StatCell
            label="Units to List"
            value={directUnitsToList.toLocaleString()}
            note={`${directFloatPct}% public float`}
          />
          <StatCell
            label="Est. Reference Proceeds"
            value={formatCurrency(estDirectProceeds, 0)}
            note={`${100 - directFloatPct}% retained by issuer`}
            tone="ok"
          />
        </div>
      )}

      {mode === "covenant" ? (
        <div className="mt-6 grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.05fr_0.95fr]">
          {/* Left: Covenant Parameters Panel */}
          <Panel>
            <PanelHeader
              title="Model Your Covenant Terms"
              meta="Finite TEB share + optional conversion reserve"
              action={<Pill tone="signal">≤25% Cap Enforced</Pill>}
            />
            <form onSubmit={handleSaveCovenant} className="space-y-5 p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="cov-name"
                    className="mb-1.5 block font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase"
                  >
                    Your Name
                  </label>
                  <input
                    id="cov-name"
                    type="text"
                    placeholder="e.g. Jordan Kim"
                    value={builderName}
                    onChange={(e) => setBuilderName(e.target.value)}
                    className="h-9 w-full rounded-md border border-rule-strong bg-paper px-3 text-[13px] text-ink outline-none placeholder:text-ink-3 focus:border-signal"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cov-project"
                    className="mb-1.5 block font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase"
                  >
                    What You&apos;re Building
                  </label>
                  <input
                    id="cov-project"
                    type="text"
                    placeholder="e.g. Autonomous Robotics Lab"
                    value={projectTitle}
                    onChange={(e) => setProjectTitle(e.target.value)}
                    className="h-9 w-full rounded-md border border-rule-strong bg-paper px-3 text-[13px] text-ink outline-none placeholder:text-ink-3 focus:border-signal"
                  />
                </div>
              </div>

              {/* Slider 1: Raise Amount */}
              <div>
                <div className="mb-2.5 flex items-center justify-between text-xs tabular-nums">
                  <span className="font-medium text-ink">
                    Target Raise Amount
                  </span>
                  <span className="font-mono font-semibold text-signal">
                    {formatCurrency(raiseAmount, 0)}
                  </span>
                </div>
                <Slider
                  name="raiseAmount"
                  aria-label="Target Raise Amount"
                  min={25000}
                  max={500000}
                  step={25000}
                  value={[raiseAmount]}
                  onValueChange={([val]) => {
                    if (typeof val === "number") setRaiseAmount(val)
                  }}
                  className={SIGNAL_SLIDER_CLASS}
                />
                <div className="mt-1.5 flex justify-between font-mono text-[10px] text-ink-3 tabular-nums">
                  <span>$25K</span>
                  <span>$100K</span>
                  <span>$250K</span>
                  <span>$500K</span>
                </div>
              </div>

              {/* Slider 2: Income / TEB Share */}
              <div>
                <div className="mb-2.5 flex items-center justify-between text-xs tabular-nums">
                  <span className="font-medium text-ink">
                    Finite Income / TEB Share
                  </span>
                  <span className="font-mono font-semibold text-ink">
                    {incomeSharePct}% for {termYears} years
                  </span>
                </div>
                <Slider
                  name="incomeSharePct"
                  aria-label="Income Share Percentage"
                  min={2}
                  max={15}
                  step={1}
                  value={[incomeSharePct]}
                  onValueChange={([val]) => {
                    if (typeof val === "number") setIncomeSharePct(val)
                  }}
                  className={SIGNAL_SLIDER_CLASS}
                />
                <div className="mt-1.5 flex justify-between font-mono text-[10px] text-ink-3 tabular-nums">
                  <span>2%</span>
                  <span>5%</span>
                  <span>10%</span>
                  <span>15%</span>
                </div>
              </div>

              {/* Slider 3: Term Years */}
              <div>
                <div className="mb-2.5 flex items-center justify-between text-xs tabular-nums">
                  <span className="font-medium text-ink">Covenant Term</span>
                  <span className="font-mono font-semibold text-ink">
                    {termYears} Years
                  </span>
                </div>
                <Slider
                  name="termYears"
                  aria-label="Covenant Term Years"
                  min={3}
                  max={10}
                  step={1}
                  value={[termYears]}
                  onValueChange={([val]) => {
                    if (typeof val === "number") setTermYears(val)
                  }}
                  className={SIGNAL_SLIDER_CLASS}
                />
                <div className="mt-1.5 flex justify-between font-mono text-[10px] text-ink-3 tabular-nums">
                  <span>3 yrs</span>
                  <span>5 yrs</span>
                  <span>7 yrs</span>
                  <span>10 yrs</span>
                </div>
              </div>

              {/* Slider 4: Optional Conversion Reserve */}
              <div>
                <div className="mb-2.5 flex items-center justify-between text-xs tabular-nums">
                  <span className="font-medium text-ink">
                    Optional Trajectory Unit Reserve
                  </span>
                  <span className="font-mono font-semibold text-ink">
                    {conversionUnitsPct}% ({reservedUnits.toLocaleString()} units)
                  </span>
                </div>
                <Slider
                  name="conversionUnitsPct"
                  aria-label="Conversion Reserve Percentage"
                  min={0}
                  max={10}
                  step={1}
                  value={[conversionUnitsPct]}
                  onValueChange={([val]) => {
                    if (typeof val === "number") setConversionUnitsPct(val)
                  }}
                  className={SIGNAL_SLIDER_CLASS}
                />
              </div>

              {/* Charter Guardrail */}
              <label className="flex items-start gap-2.5 rounded-md border border-rule bg-paper p-3 text-xs text-ink-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={charterAgreed}
                  onChange={(e) => setCharterAgreed(e.target.checked)}
                  className="mt-0.5 accent-[var(--signal)]"
                />
                <span>
                  I acknowledge Preflop&apos;s hard charter cap: total lifetime
                  human capital commitments across all instruments may never
                  exceed 25%.
                </span>
              </label>

              <button
                type="submit"
                disabled={!charterAgreed}
                className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-ink text-[13px] font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-40 cursor-pointer"
              >
                <SlidersHorizontal className="size-3.5" strokeWidth={1.75} />
                Save Covenant Term Sheet Preview
              </button>
            </form>
          </Panel>

          {/* Right: Multi-Year Cashflow Projection + Guardrails */}
          <div className="space-y-4">
            <Panel>
              <PanelHeader
                title="Multi-Year TEB & Payout Projection"
                meta="Assumes 16% compounded annual TEB growth"
                action={<Pill tone="muted">Preview</Pill>}
              />
              <div className="p-4">
                <CovenantProjectionChart
                  raiseAmount={raiseAmount}
                  incomeSharePct={incomeSharePct}
                  termYears={termYears}
                />
              </div>
            </Panel>

            <Panel>
              <PanelHeader
                title="Charter Guardrails"
                meta="Protocol-enforced invariants"
              />
              <div className="divide-y divide-rule text-xs">
                <div className="flex items-center justify-between px-4 py-2.5">
                  <span className="text-ink-2">Active Commitment / Cap</span>
                  <span className="font-mono font-medium text-ok tabular-nums">
                    {maxActiveCommitPct}% / 25% max
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-2.5">
                  <span className="text-ink-2">Non-Dilutive Equity</span>
                  <span className="font-mono text-ink">
                    0% company cap-table dilution
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-2.5">
                  <span className="text-ink-2">Downside Floor</span>
                  <span className="font-mono text-ink">
                    $0 payment below income floor
                  </span>
                </div>
              </div>
            </Panel>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.05fr_0.95fr]">
          {/* Left: 7 Hard Eligibility Gates */}
          <Panel>
            <PanelHeader
              title="Direct Listing Eligibility (7 Hard Gates)"
              meta={`${passedGatesCount} of ${ELIGIBILITY_GATES.length} verified`}
              action={
                <Pill tone={allGatesPassed ? "ok" : "warn"}>
                  {allGatesPassed ? "Eligible" : "Incomplete"}
                </Pill>
              }
            />
            <div className="divide-y divide-rule">
              {ELIGIBILITY_GATES.map((gate, idx) => {
                const checked = checkedGates[idx] ?? false
                return (
                  <button
                    key={gate}
                    type="button"
                    onClick={() => toggleGate(idx)}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left text-xs transition-colors hover:bg-paper/75 cursor-pointer"
                  >
                    <span
                      className={cn(
                        "mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded border",
                        checked
                          ? "border-ok bg-ok text-paper"
                          : "border-rule-strong bg-paper"
                      )}
                    >
                      {checked ? <Check className="size-3" /> : null}
                    </span>
                    <span
                      className={cn(
                        "leading-relaxed",
                        checked ? "text-ink" : "text-ink-2"
                      )}
                    >
                      {gate}
                    </span>
                  </button>
                )
              })}
            </div>
          </Panel>

          {/* Right: Direct Listing Configurator + Pipeline */}
          <div className="space-y-4">
            <Panel>
              <PanelHeader
                title="Configure Perpetual Trajectory Float"
                meta="Reference pricing preview"
              />
              <form onSubmit={handleSaveDirect} className="space-y-4 p-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="dl-ticker"
                      className="mb-1.5 block font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase"
                    >
                      Desired Ticker
                    </label>
                    <input
                      id="dl-ticker"
                      type="text"
                      maxLength={5}
                      value={ticker}
                      onChange={(e) => setTicker(e.target.value.toUpperCase())}
                      className="h-9 w-full rounded-md border border-rule-strong bg-paper px-3 font-mono text-[13px] font-medium text-ink uppercase outline-none focus:border-signal"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="dl-teb"
                      className="mb-1.5 block font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase"
                    >
                      Trailing Annual TEB (USD)
                    </label>
                    <input
                      id="dl-teb"
                      type="number"
                      min={100000}
                      step={20000}
                      value={annualTebUsd}
                      onChange={(e) =>
                        setAnnualTebUsd(Math.max(50000, Number(e.target.value) || 0))
                      }
                      className="h-9 w-full rounded-md border border-rule-strong bg-paper px-3 font-mono text-[13px] text-ink tabular-nums outline-none focus:border-signal"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2.5 flex items-center justify-between text-xs tabular-nums">
                    <span className="font-medium text-ink">
                      Initial Public Float
                    </span>
                    <span className="font-mono font-semibold text-signal">
                      {directFloatPct}% ({directUnitsToList.toLocaleString()}{" "}
                      units)
                    </span>
                  </div>
                  <Slider
                    name="directFloatPct"
                    aria-label="Direct Listing Float Percentage"
                    min={2}
                    max={20}
                    step={1}
                    value={[directFloatPct]}
                    onValueChange={([val]) => {
                      if (typeof val === "number") setDirectFloatPct(val)
                    }}
                    className={SIGNAL_SLIDER_CLASS}
                  />
                </div>

                <button
                  type="submit"
                  disabled={!allGatesPassed || !charterAgreed}
                  className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-ink text-[13px] font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-40 cursor-pointer"
                >
                  <FileCheck2 className="size-3.5" strokeWidth={1.75} />
                  {allGatesPassed
                    ? "Save Direct Listing Preview"
                    : `Complete ${ELIGIBILITY_GATES.length - passedGatesCount} Remaining Gates`}
                </button>
              </form>
            </Panel>

            <Panel>
              <PanelHeader
                title="6-Stage Issuance Audit Pipeline"
                meta="Standard pre-trading sequence"
              />
              <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-3">
                {REVIEW_PIPELINE.map((stage, i) => (
                  <div
                    key={stage}
                    className="rounded-md border border-rule bg-paper px-3 py-2"
                  >
                    <p className="font-mono text-[10px] text-ink-3">
                      0{i + 1}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-ink">
                      {stage}
                    </p>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </div>
      )}

      {/* Saved Drafts Table */}
      {drafts.length > 0 ? (
        <Panel className="mt-6 overflow-hidden">
          <PanelHeader
            title="Saved Term Sheet Drafts"
            meta={`${drafts.length} stored locally`}
          />
          <div className="divide-y divide-rule">
            {drafts.map((d) => (
              <div
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[13px]"
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="size-4 text-ok" />
                  <div>
                    <p className="font-medium text-ink">{d.projectTitle}</p>
                    <p className="font-mono text-[11px] text-ink-3">
                      {d.builderName} · {d.createdAt} · Retained {d.retainedPct}
                      %
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <Pill tone={d.mode === "covenant" ? "signal" : "neutral"}>
                    {d.mode === "covenant" ? "Covenant" : "Direct List"}
                  </Pill>
                  {d.raiseAmount ? (
                    <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                      {formatCurrency(d.raiseAmount, 0)}
                    </span>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </Panel>
      ) : (
        <div className="mt-6 flex items-center gap-2.5 rounded-lg border border-rule bg-paper-raised px-4 py-3 text-xs text-ink-2">
          <ShieldCheck className="size-4 shrink-0 text-signal" />
          <span>
            All term sheet simulations are saved strictly to your browser&apos;s
            local storage and never broadcast to external counterparties.
          </span>
        </div>
      )}
    </PageBody>
  )
}
