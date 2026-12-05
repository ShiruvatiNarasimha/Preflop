"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  ArrowLeft,
  ShieldCheck,
  Star,
} from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import {
  ConvictionRadarChart,
  MilestoneTradingChart,
  TrajectoryTradingChart,
  type CrosshairReadout,
} from "./charts"
import {
  formatCompactVolume,
  formatCurrency,
  formatMultiplier,
  generateTradingViewCandles,
  generateTradingViewProbabilitySeries,
  generateTrajectoryPriceSeries,
  type PersonProfile,
  type TimeframeKey,
} from "./market-catalog"
import {
  BarList,
  Dot,
  PageHeader,
  Panel,
  PanelHeader,
  Pill,
  StatCell,
} from "./primitives"
import {
  useLiveTape,
  useMilestonePrice,
  useMilestoneVolume,
  usePreflop,
  useTrajectorySpot,
} from "./store"

interface PersonTerminalProps {
  person: PersonProfile
}

const PRESET_AMOUNTS = [100, 500, 1000, 2500] as const
const TIMEFRAMES: TimeframeKey[] = ["1D", "1W", "1M", "All"]

const MilestoneTableRow = React.memo(function MilestoneTableRow({
  milestone,
  isSelected,
  onSelect,
}: {
  milestone: PersonProfile["milestones"][number]
  isSelected: boolean
  onSelect: (id: string) => void
}) {
  const yesCents = useMilestonePrice(milestone.id, milestone.baseYesCents)
  const noCents = 100 - yesCents
  const vol = useMilestoneVolume(milestone.id, milestone.baseVolume)

  return (
    <tr
      onClick={() => onSelect(milestone.id)}
      className={cn(
        "cursor-pointer transition-colors",
        isSelected ? "bg-paper-sunken/85" : "hover:bg-paper/75"
      )}
    >
      <td className="py-3 pr-3 pl-4 align-middle">
        <p className="font-medium text-ink">{milestone.title}</p>
        <p className="mt-0.5 max-w-[360px] truncate text-xs text-ink-3">
          {milestone.question}
        </p>
      </td>
      <td className="hidden px-3 py-3 align-middle font-mono text-[11px] text-ink-3 sm:table-cell">
        {milestone.closes}
      </td>
      <td className="hidden px-3 py-3 text-right align-middle font-mono text-[11px] text-ink-2 tabular-nums md:table-cell">
        {formatCompactVolume(vol)}
      </td>
      <td className="px-3 py-3 text-right align-middle font-mono text-xs font-semibold text-ok tabular-nums">
        {yesCents}¢
      </td>
      <td className="py-3 pr-4 pl-2 text-right align-middle font-mono text-xs font-semibold text-signal tabular-nums">
        {noCents}¢
      </td>
    </tr>
  )
})

function PersonLiveTape({ personSlug }: { personSlug: string }) {
  const liveTape = useLiveTape()
  const personTrades = React.useMemo(() => {
    const matched = liveTape.filter((t) => t.personSlug === personSlug)
    return matched.length >= 3 ? matched.slice(0, 8) : liveTape.slice(0, 8)
  }, [liveTape, personSlug])

  return (
    <ul className="divide-y divide-rule">
      {personTrades.map((t) => (
        <li
          key={t.id}
          className="flex items-center justify-between gap-2 px-4 py-2 text-xs tabular-nums"
        >
          <div className="flex min-w-0 items-center gap-2">
            <Pill tone={t.side === "Yes" ? "ok" : "signal"}>
              {t.action} {t.side}
            </Pill>
            <span className="truncate text-ink-2">{t.instrument}</span>
          </div>
          <div className="flex shrink-0 items-center gap-2.5 font-mono text-[11px]">
            <span className="font-medium text-ink">{t.priceDisplay}</span>
            <span className="text-ink-3">×{t.quantity}</span>
            <span className="hidden text-[10px] text-ink-3 sm:inline">
              {t.timestamp}
            </span>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function PersonTerminal({ person }: PersonTerminalProps) {
  const searchParams = useSearchParams()
  const {
    user,
    cashBalance,
    toggleWatchlist,
    getMilestoneYesCents,
    milestonePositions,
    trajectoryPositions,
    buyMilestone,
    sellMilestone,
    buyTrajectoryUnits,
    sellTrajectoryUnits,
  } = usePreflop()

  const initialView =
    searchParams.get("view") === "trajectory" ? "trajectory" : "milestones"
  const initialMilestoneId = searchParams.get("milestone")
  const initialSide = searchParams.get("side") === "No" ? "No" : "Yes"

  const [marketMode, setMarketMode] = React.useState<
    "milestones" | "trajectory"
  >(initialView)
  const [selectedMilestoneId, setSelectedMilestoneId] = React.useState(
    person.milestones.some((m) => m.id === initialMilestoneId)
      ? initialMilestoneId!
      : person.milestones[0]!.id
  )
  const [chartMode, setChartMode] = React.useState<
    "compare" | "price" | "candles"
  >("price")
  const [timeframe, setTimeframe] = React.useState<TimeframeKey>("1M")
  const [crosshair, setCrosshair] = React.useState<CrosshairReadout | null>(
    null
  )
  const [trajCrosshair, setTrajCrosshair] =
    React.useState<CrosshairReadout | null>(null)
  const [bookSide, setBookSide] = React.useState<"Yes" | "No">("Yes")

  // Order ticket state
  const [ticketAction, setTicketAction] = React.useState<"Buy" | "Sell">("Buy")
  const [orderType, setOrderType] = React.useState<"Market" | "Limit">("Market")
  const [outcomeSide, setOutcomeSide] = React.useState<"Yes" | "No">(
    initialSide
  )
  const [stakeStr, setStakeStr] = React.useState("500")
  const [limitCentsStr, setLimitCentsStr] = React.useState("")
  const [sellQtyStr, setSellQtyStr] = React.useState("")
  const [trajAction, setTrajAction] = React.useState<"Buy" | "Sell">("Buy")
  const [trajUnitsStr, setTrajUnitsStr] = React.useState("10")

  const activeMilestone =
    person.milestones.find((m) => m.id === selectedMilestoneId) ??
    person.milestones[0]!

  // Fine-grained live subscriptions ONLY for the active milestone & trajectory spot
  const activeYesCents = useMilestonePrice(
    activeMilestone.id,
    activeMilestone.baseYesCents
  )
  const activeNoCents = 100 - activeYesCents
  const activeVolume = useMilestoneVolume(
    activeMilestone.id,
    activeMilestone.baseVolume
  )
  const trajSpot = useTrajectorySpot(person.slug, person.trajectory.spotPrice)

  const currentMarketCents =
    outcomeSide === "Yes" ? activeYesCents : activeNoCents
  const effectiveLimitCents =
    orderType === "Limit"
      ? Math.max(1, Math.min(99, Number(limitCentsStr) || currentMarketCents))
      : currentMarketCents

  React.useEffect(() => {
    setLimitCentsStr(String(currentMarketCents))
  }, [activeMilestone.id, outcomeSide, currentMarketCents])

  const activePosition = milestonePositions.find(
    (p) =>
      p.personSlug === person.slug &&
      p.milestoneId === activeMilestone.id &&
      p.side === outcomeSide
  )

  React.useEffect(() => {
    if (activePosition) {
      setSellQtyStr(String(activePosition.contracts))
    } else {
      setSellQtyStr("")
    }
  }, [activePosition])

  const trajPosition = trajectoryPositions.find(
    (p) => p.personSlug === person.slug
  )

  // Memoized TradingView series
  const activeTvSeries = React.useMemo(
    () =>
      generateTradingViewProbabilitySeries(
        activeMilestone.id,
        activeYesCents,
        activeMilestone.delta24h,
        timeframe
      ),
    [activeMilestone.id, activeMilestone.delta24h, activeYesCents, timeframe]
  )

  const activeTvCandles = React.useMemo(
    () =>
      generateTradingViewCandles(
        activeMilestone.id,
        activeYesCents,
        activeMilestone.delta24h,
        timeframe
      ),
    [activeMilestone.id, activeMilestone.delta24h, activeYesCents, timeframe]
  )

  const compareTvSeries = React.useMemo(
    () =>
      person.milestones.map((m) => ({
        id: m.id,
        title: m.title,
        color: m.seriesColor,
        isActive: m.id === activeMilestone.id,
        data: generateTradingViewProbabilitySeries(
          m.id,
          getMilestoneYesCents(m.id, m.baseYesCents),
          m.delta24h,
          timeframe
        ),
      })),
    [person.milestones, activeMilestone.id, timeframe, getMilestoneYesCents]
  )

  const trajTvSeries = React.useMemo(
    () =>
      generateTrajectoryPriceSeries(
        person.slug,
        trajSpot,
        person.trajectory.change24hPct,
        timeframe
      ),
    [person.slug, person.trajectory.change24hPct, trajSpot, timeframe]
  )

  // Dynamic two-sided order book
  const bookCenter = bookSide === "Yes" ? activeYesCents : activeNoCents
  const asks = React.useMemo(
    () =>
      [5, 4, 3, 2, 1]
        .map((offset) => {
          const price = Math.min(99, bookCenter + offset)
          const contracts = 620 + offset * 240 + activeMilestone.index * 85
          return { price, contracts, total: (price / 100) * contracts }
        })
        .filter(
          (row, idx, arr) => arr.findIndex((r) => r.price === row.price) === idx
        ),
    [bookCenter, activeMilestone.index]
  )

  const bids = React.useMemo(
    () =>
      [0, 1, 2, 3, 4]
        .map((offset) => {
          const price = Math.max(1, bookCenter - offset)
          const contracts = 780 + offset * 290 + activeMilestone.index * 70
          return { price, contracts, total: (price / 100) * contracts }
        })
        .filter(
          (row, idx, arr) => arr.findIndex((r) => r.price === row.price) === idx
        ),
    [bookCenter, activeMilestone.index]
  )

  const maxDepth = Math.max(
    ...asks.map((a) => a.contracts),
    ...bids.map((b) => b.contracts),
    1
  )

  // Buy math
  const stakeUsd = Math.max(0, Number(stakeStr) || 0)
  const estContracts = Math.floor(stakeUsd / (effectiveLimitCents / 100 + 0.01))
  const estNotional = estContracts * (effectiveLimitCents / 100)
  const estFee = estContracts * 0.01
  const estTotalDebit = estNotional + estFee
  const estMaxPayout = estContracts
  const estProfit = Math.max(0, estMaxPayout - estTotalDebit)
  const estRoi = estTotalDebit > 0 ? (estProfit / estTotalDebit) * 100 : 0

  // Trajectory math
  const trajUnits = Math.max(0, Math.floor(Number(trajUnitsStr) || 0))
  const trajNotional = trajUnits * trajSpot
  const trajFee = trajNotional * 0.0025
  const trajTotalDebit = trajNotional + trajFee

  const isWatched = user.watchlist.includes(person.slug)

  const handleMilestoneSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (ticketAction === "Buy") {
      buyMilestone({
        person,
        milestone: activeMilestone,
        side: outcomeSide,
        stakeUsd,
        limitPriceCents:
          orderType === "Limit" ? effectiveLimitCents : undefined,
      })
    } else if (activePosition) {
      sellMilestone(
        activePosition.key,
        Math.max(1, Number(sellQtyStr) || activePosition.contracts)
      )
    }
  }

  const handleTrajectorySubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (trajAction === "Buy") {
      buyTrajectoryUnits({ person, units: trajUnits })
    } else if (trajPosition) {
      sellTrajectoryUnits(person.slug, Math.min(trajPosition.units, trajUnits))
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Top Editorial Header + KPI Strip */}
      <div className="border-b border-rule px-4 pt-5 pb-5 sm:px-6 lg:px-8">
        <div className="mb-3 flex items-center gap-2">
          <Link
            href="/markets"
            className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-3 hover:text-ink transition-colors"
          >
            <ArrowLeft className="size-3" />
            <span>Back to Markets Matrix</span>
          </Link>
        </div>

        <PageHeader
          eyebrow={`${person.category} · ${person.company} · ${person.trajectory.ticker}`}
          title={person.name}
          description={person.bio}
          actions={
            <>
              <button
                type="button"
                onClick={() => toggleWatchlist(person.slug)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-[13px] transition-colors cursor-pointer",
                  isWatched
                    ? "border-signal bg-signal-soft font-medium text-signal"
                    : "border-rule-strong bg-paper-raised text-ink-2 hover:border-ink-3 hover:text-ink"
                )}
              >
                <Star
                  className={cn("size-3.5", isWatched && "fill-signal")}
                  strokeWidth={1.75}
                />
                {isWatched ? "Watching" : "Watch"}
              </button>

              <div className="inline-flex rounded-md border border-rule bg-paper-raised p-0.5">
                <button
                  type="button"
                  onClick={() => setMarketMode("milestones")}
                  className={cn(
                    "h-7 rounded px-3 text-xs transition-colors cursor-pointer",
                    marketMode === "milestones"
                      ? "bg-ink font-medium text-paper"
                      : "text-ink-2 hover:text-ink"
                  )}
                >
                  Milestones ({person.milestones.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMarketMode("trajectory")}
                  className={cn(
                    "h-7 rounded px-3 text-xs transition-colors cursor-pointer",
                    marketMode === "trajectory"
                      ? "bg-ink font-medium text-paper"
                      : "text-ink-2 hover:text-ink"
                  )}
                >
                  Trajectory ({person.trajectory.ticker})
                </button>
              </div>
            </>
          }
        />

        {/* Hairline 6-Cell Stat Strip */}
        <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-rule bg-rule sm:grid-cols-3 lg:grid-cols-6">
          <StatCell
            label="Active Yes"
            value={`${activeYesCents}¢`}
            note={`${formatMultiplier(activeYesCents)} implied payout`}
            tone="ok"
          />
          <StatCell
            label="Active No"
            value={`${activeNoCents}¢`}
            note={`${formatMultiplier(activeNoCents)} implied payout`}
            tone="signal"
          />
          <StatCell
            label="Contract Volume"
            value={formatCompactVolume(activeVolume)}
            note={`Closes ${activeMilestone.closes}`}
          />
          <StatCell
            label={`${person.trajectory.ticker} Spot`}
            value={formatCurrency(trajSpot)}
            note={`${person.trajectory.change24hPct >= 0 ? "+" : ""}${person.trajectory.change24hPct.toFixed(1)}% 24h`}
            tone={person.trajectory.change24hPct >= 0 ? "ok" : "signal"}
          />
          <StatCell
            label="Float / Units"
            value={`${person.trajectory.listedPct}%`}
            note={`${person.trajectory.authorizedUnits.toLocaleString()} auth units`}
          />
          <StatCell
            label="Buying Power"
            value={formatCurrency(cashBalance, 0)}
            note="Simulated $100K desk"
          />
        </div>
      </div>

      {/* Main Split Terminal: Left Charts + Tables | Right Sticky Order Ticket */}
      <div className="grid min-h-0 flex-1 grid-cols-1 xl:grid-cols-[minmax(0,1fr)_390px]">
        {/* Left Analytics & Market Matrix Column */}
        <div className="min-w-0 space-y-5 border-r border-rule p-4 sm:p-6">
          {marketMode === "milestones" ? (
            <>
              {/* Chart Panel */}
              <Panel className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule px-4 py-2.5">
                  <div className="min-w-0">
                    <h2 className="truncate text-[13px] font-semibold text-ink">
                      {activeMilestone.title}
                    </h2>
                    <p className="font-mono text-[11px] text-ink-3 tabular-nums">
                      {crosshair ? (
                        <>
                          {crosshair.timeLabel} ·{" "}
                          {crosshair.ohlc
                            ? `O ${crosshair.ohlc.open}¢ H ${crosshair.ohlc.high}¢ L ${crosshair.ohlc.low}¢ C ${crosshair.ohlc.close}¢`
                            : `Yes ${crosshair.value}¢`}
                        </>
                      ) : (
                        <>
                          Yes {activeYesCents}¢ · No {activeNoCents}¢ ·{" "}
                          {activeMilestone.verificationSource}
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded border border-rule bg-paper p-0.5">
                      {(["price", "candles", "compare"] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setChartMode(m)}
                          className={cn(
                            "h-6 rounded px-2 font-mono text-[10px] uppercase transition-colors cursor-pointer",
                            chartMode === m
                              ? "bg-ink font-medium text-paper"
                              : "text-ink-3 hover:text-ink"
                          )}
                        >
                          {m}
                        </button>
                      ))}
                    </div>

                    <div className="inline-flex rounded border border-rule bg-paper p-0.5">
                      {TIMEFRAMES.map((tf) => (
                        <button
                          key={tf}
                          type="button"
                          onClick={() => setTimeframe(tf)}
                          className={cn(
                            "h-6 rounded px-2 font-mono text-[10px] uppercase transition-colors cursor-pointer",
                            timeframe === tf
                              ? "bg-paper-sunken font-medium text-ink"
                              : "text-ink-3 hover:text-ink"
                          )}
                        >
                          {tf}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-3">
                  <MilestoneTradingChart
                    mode={chartMode}
                    activeSeries={activeTvSeries}
                    candles={activeTvCandles}
                    compareSeries={compareTvSeries}
                    onCrosshairMove={setCrosshair}
                  />
                </div>
              </Panel>

              {/* Auditable Milestones Table */}
              <Panel className="overflow-hidden">
                <PanelHeader
                  title="Milestone Contracts"
                  meta={`${person.milestones.length} active binary markets`}
                />
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-rule bg-paper font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                        <th className="py-2 pr-3 pl-4">Milestone</th>
                        <th className="hidden px-3 py-2 sm:table-cell">
                          Closes
                        </th>
                        <th className="hidden px-3 py-2 text-right md:table-cell">
                          Volume
                        </th>
                        <th className="px-3 py-2 text-right">Yes</th>
                        <th className="py-2 pr-4 pl-2 text-right">No</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rule bg-paper-raised">
                      {person.milestones.map((m) => (
                        <MilestoneTableRow
                          key={m.id}
                          milestone={m}
                          isSelected={m.id === activeMilestone.id}
                          onSelect={setSelectedMilestoneId}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>

              {/* Order Book + Live Tape Row */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Panel className="overflow-hidden">
                  <PanelHeader
                    title="Order Book Depth"
                    meta={`${bookSide} contracts`}
                    action={
                      <div className="inline-flex rounded border border-rule bg-paper p-0.5">
                        {(["Yes", "No"] as const).map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setBookSide(s)}
                            className={cn(
                              "h-5 rounded px-2 font-mono text-[10px] uppercase cursor-pointer",
                              bookSide === s
                                ? "bg-ink text-paper"
                                : "text-ink-3 hover:text-ink"
                            )}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    }
                  />
                  <div className="p-3 font-mono text-[11px] tabular-nums">
                    <div className="mb-1.5 grid grid-cols-3 text-[10px] text-ink-3 uppercase">
                      <span>Price</span>
                      <span className="text-right">Contracts</span>
                      <span className="text-right">Total</span>
                    </div>
                    <div className="space-y-1">
                      {asks.map((a) => (
                        <div
                          key={`ask-${a.price}`}
                          className="relative grid grid-cols-3 rounded px-1.5 py-0.5"
                        >
                          <span
                            className="pointer-events-none absolute inset-y-0 right-0 rounded bg-signal-soft/70"
                            style={{
                              width: `${Math.round((a.contracts / maxDepth) * 100)}%`,
                            }}
                          />
                          <span className="relative text-signal">
                            {a.price}¢
                          </span>
                          <span className="relative text-right text-ink">
                            {a.contracts.toLocaleString()}
                          </span>
                          <span className="relative text-right text-ink-3">
                            {formatCurrency(a.total, 0)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="my-2 border-y border-rule py-1 text-center text-[10px] text-ink-3">
                      Spread 1¢ · Mid {bookCenter}¢
                    </div>
                    <div className="space-y-1">
                      {bids.map((b) => (
                        <div
                          key={`bid-${b.price}`}
                          className="relative grid grid-cols-3 rounded px-1.5 py-0.5"
                        >
                          <span
                            className="pointer-events-none absolute inset-y-0 right-0 rounded bg-ok/15"
                            style={{
                              width: `${Math.round((b.contracts / maxDepth) * 100)}%`,
                            }}
                          />
                          <span className="relative text-ok">{b.price}¢</span>
                          <span className="relative text-right text-ink">
                            {b.contracts.toLocaleString()}
                          </span>
                          <span className="relative text-right text-ink-3">
                            {formatCurrency(b.total, 0)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </Panel>

                <Panel className="overflow-hidden">
                  <PanelHeader
                    title="Recent Order Flow"
                    meta="Live simulated tape"
                    action={
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-ink-3 uppercase">
                        <Dot tone="ok" live />
                        Live
                      </span>
                    }
                  />
                  <PersonLiveTape personSlug={person.slug} />
                </Panel>
              </div>
            </>
          ) : (
            <>
              {/* Trajectory Unit Chart */}
              <Panel className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule px-4 py-2.5">
                  <div>
                    <h2 className="text-[13px] font-semibold text-ink">
                      {person.trajectory.ticker} Perpetual Trajectory Unit
                    </h2>
                    <p className="font-mono text-[11px] text-ink-3 tabular-nums">
                      {trajCrosshair
                        ? `${trajCrosshair.timeLabel} · ${formatCurrency(trajCrosshair.value ?? trajSpot)}`
                        : `Spot ${formatCurrency(trajSpot)} · Conviction ${person.trajectory.convictionScore}/100`}
                    </p>
                  </div>
                  <div className="inline-flex rounded border border-rule bg-paper p-0.5">
                    {TIMEFRAMES.map((tf) => (
                      <button
                        key={tf}
                        type="button"
                        onClick={() => setTimeframe(tf)}
                        className={cn(
                          "h-6 rounded px-2 font-mono text-[10px] uppercase transition-colors cursor-pointer",
                          timeframe === tf
                            ? "bg-paper-sunken font-medium text-ink"
                            : "text-ink-3 hover:text-ink"
                        )}
                      >
                        {tf}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="p-3">
                  <TrajectoryTradingChart
                    series={trajTvSeries}
                    onCrosshairMove={setTrajCrosshair}
                  />
                </div>
              </Panel>

              {/* Conviction Engine Radar + Signal Breakdown */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Panel>
                  <PanelHeader
                    title="Conviction Signal Radar"
                    meta="Composite 0-100 telemetry"
                  />
                  <div className="p-4">
                    <ConvictionRadarChart signals={person.trajectory.signals} />
                  </div>
                </Panel>

                <Panel>
                  <PanelHeader
                    title="Signal Breakdown"
                    meta="Verified public indicators"
                  />
                  <div className="p-4">
                    <BarList
                      max={100}
                      format={(v) => `${v}/100`}
                      color="var(--viz-1)"
                      items={person.trajectory.signals.map((s) => ({
                        label: s.name,
                        value: s.score,
                        highlight: s.score >= 85,
                      }))}
                    />
                  </div>
                </Panel>
              </div>
            </>
          )}
        </div>

        {/* Right Column: Sticky Order Execution Ticket */}
        <aside className="flex flex-col bg-paper-raised p-4 sm:p-5">
          {marketMode === "milestones" ? (
            <form onSubmit={handleMilestoneSubmit} className="space-y-4">
              <div className="flex items-center justify-between border-b border-rule pb-3">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                    Milestone Order Ticket
                  </p>
                  <p className="mt-0.5 text-[13px] font-semibold text-ink">
                    {activeMilestone.title}
                  </p>
                </div>
                <Pill tone="muted">{orderType}</Pill>
              </div>

              {/* Buy / Sell + Market / Limit */}
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex flex-1 rounded-md border border-rule bg-paper p-0.5">
                  {(["Buy", "Sell"] as const).map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setTicketAction(a)}
                      className={cn(
                        "h-7 flex-1 rounded text-xs transition-colors cursor-pointer",
                        ticketAction === a
                          ? "bg-ink font-medium text-paper"
                          : "text-ink-2 hover:text-ink"
                      )}
                    >
                      {a}
                    </button>
                  ))}
                </div>

                <div className="inline-flex rounded-md border border-rule bg-paper p-0.5">
                  {(["Market", "Limit"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setOrderType(t)}
                      className={cn(
                        "h-7 rounded px-2.5 text-xs transition-colors cursor-pointer",
                        orderType === t
                          ? "bg-paper-sunken font-medium text-ink"
                          : "text-ink-3 hover:text-ink"
                      )}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Yes / No Outcome Cards */}
              <div className="grid grid-cols-2 gap-2 tabular-nums">
                <button
                  type="button"
                  onClick={() => setOutcomeSide("Yes")}
                  className={cn(
                    "rounded-md border p-3 text-left transition-colors cursor-pointer",
                    outcomeSide === "Yes"
                      ? "border-ok bg-ok/10"
                      : "border-rule bg-paper hover:border-rule-strong"
                  )}
                >
                  <span className="font-mono text-[10px] text-ok uppercase">
                    Yes
                  </span>
                  <div className="mt-1 text-lg font-semibold text-ink">
                    {activeYesCents}¢
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setOutcomeSide("No")}
                  className={cn(
                    "rounded-md border p-3 text-left transition-colors cursor-pointer",
                    outcomeSide === "No"
                      ? "border-signal bg-signal-soft"
                      : "border-rule bg-paper hover:border-rule-strong"
                  )}
                >
                  <span className="font-mono text-[10px] text-signal uppercase">
                    No
                  </span>
                  <div className="mt-1 text-lg font-semibold text-ink">
                    {activeNoCents}¢
                  </div>
                </button>
              </div>

              {orderType === "Limit" && ticketAction === "Buy" ? (
                <div>
                  <label
                    htmlFor="limit-cents-input"
                    className="mb-1.5 block font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase"
                  >
                    Limit Price (1¢ – 99¢)
                  </label>
                  <input
                    id="limit-cents-input"
                    type="number"
                    min={1}
                    max={99}
                    value={limitCentsStr}
                    onChange={(e) => setLimitCentsStr(e.target.value)}
                    className="h-9 w-full rounded-md border border-rule-strong bg-paper px-3 font-mono text-sm text-ink tabular-nums outline-none focus:border-signal"
                  />
                </div>
              ) : null}

              {ticketAction === "Buy" ? (
                <>
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="stake-usd-input"
                        className="font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase"
                      >
                        Stake (USD)
                      </label>
                      <span className="font-mono text-[11px] text-ink-3 tabular-nums">
                        Cash {formatCurrency(cashBalance)}
                      </span>
                    </div>
                    <input
                      id="stake-usd-input"
                      type="number"
                      min={5}
                      step={5}
                      value={stakeStr}
                      onChange={(e) => setStakeStr(e.target.value)}
                      className="h-9 w-full rounded-md border border-rule-strong bg-paper px-3 font-mono text-sm font-medium text-ink tabular-nums outline-none focus:border-signal"
                    />
                    <div className="mt-2 grid grid-cols-4 gap-1.5">
                      {PRESET_AMOUNTS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setStakeStr(String(amt))}
                          className={cn(
                            "h-7 rounded font-mono text-[11px] cursor-pointer tabular-nums",
                            Number(stakeStr) === amt
                              ? "bg-ink font-medium text-paper"
                              : "border border-rule bg-paper text-ink-2 hover:border-rule-strong"
                          )}
                        >
                          ${amt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5 rounded-md border border-rule bg-paper p-3 text-xs tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-ink-3">Contracts</span>
                      <span className="font-mono font-medium text-ink">
                        {estContracts.toLocaleString()} {outcomeSide}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink-3">Clearing fee (1¢)</span>
                      <span className="font-mono text-ink-2">
                        {formatCurrency(estFee)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-rule pt-1.5">
                      <span className="font-medium text-ink">Max Payout</span>
                      <span className="font-mono font-semibold text-ok">
                        {formatCurrency(estMaxPayout)} (+{estRoi.toFixed(1)}%)
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={estContracts < 1 || estTotalDebit > cashBalance}
                    className="h-9 w-full rounded-md bg-ink text-[13px] font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-40 cursor-pointer"
                  >
                    Buy {estContracts.toLocaleString()} {outcomeSide} @{" "}
                    {effectiveLimitCents}¢
                  </button>
                </>
              ) : activePosition ? (
                <>
                  <div className="rounded-md border border-rule bg-paper p-3 text-xs tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-ink-3">Open Position</span>
                      <span className="font-mono font-medium text-ink">
                        {activePosition.contracts.toLocaleString()}{" "}
                        {activePosition.side}
                      </span>
                    </div>
                    <div className="mt-1 flex justify-between">
                      <span className="text-ink-3">Avg Cost / Mark</span>
                      <span className="font-mono text-ink">
                        {activePosition.avgPriceCents}¢ → {currentMarketCents}¢
                      </span>
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="sell-qty-input"
                      className="mb-1.5 block font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase"
                    >
                      Contracts to Close
                    </label>
                    <input
                      id="sell-qty-input"
                      type="number"
                      min={1}
                      max={activePosition.contracts}
                      value={sellQtyStr}
                      onChange={(e) => setSellQtyStr(e.target.value)}
                      className="h-9 w-full rounded-md border border-rule-strong bg-paper px-3 font-mono text-sm text-ink tabular-nums outline-none focus:border-signal"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-9 w-full rounded-md bg-signal text-[13px] font-medium text-paper transition-opacity hover:opacity-90 cursor-pointer"
                  >
                    Close {Number(sellQtyStr) || activePosition.contracts}{" "}
                    {outcomeSide} @ {currentMarketCents}¢
                  </button>
                </>
              ) : (
                <div className="rounded-md border border-rule bg-paper p-4 text-center font-mono text-xs text-ink-3">
                  You hold 0 {outcomeSide} contracts for this milestone.
                </div>
              )}

              <div className="flex items-start gap-2 rounded-md border border-rule bg-paper p-3 text-xs leading-relaxed text-ink-2">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-signal" />
                <span>
                  Verification: {activeMilestone.verificationSource}. Closes{" "}
                  {activeMilestone.closes} at 23:59 UTC.
                </span>
              </div>
            </form>
          ) : (
            <form onSubmit={handleTrajectorySubmit} className="space-y-4">
              <div className="flex items-center justify-between border-b border-rule pb-3">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                    Perpetual Unit Ticket
                  </p>
                  <p className="mt-0.5 text-[13px] font-semibold text-ink">
                    {person.trajectory.ticker} · {formatCurrency(trajSpot)}
                  </p>
                </div>
                <Pill tone="neutral">{person.trajectory.listedPct}% Listed</Pill>
              </div>

              <div className="inline-flex w-full rounded-md border border-rule bg-paper p-0.5">
                {(["Buy", "Sell"] as const).map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setTrajAction(a)}
                    className={cn(
                      "h-7 flex-1 rounded text-xs transition-colors cursor-pointer",
                      trajAction === a
                        ? "bg-ink font-medium text-paper"
                        : "text-ink-2 hover:text-ink"
                    )}
                  >
                    {a} Units
                  </button>
                ))}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="traj-units-input"
                    className="font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase"
                  >
                    Quantity (Units)
                  </label>
                  <span className="font-mono text-[11px] text-ink-3 tabular-nums">
                    {trajPosition
                      ? `Held: ${trajPosition.units}`
                      : `Cash ${formatCurrency(cashBalance, 0)}`}
                  </span>
                </div>
                <input
                  id="traj-units-input"
                  type="number"
                  min={1}
                  value={trajUnitsStr}
                  onChange={(e) => setTrajUnitsStr(e.target.value)}
                  className="h-9 w-full rounded-md border border-rule-strong bg-paper px-3 font-mono text-sm font-medium text-ink tabular-nums outline-none focus:border-signal"
                />
              </div>

              <div className="space-y-1.5 rounded-md border border-rule bg-paper p-3 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-ink-3">Spot Price</span>
                  <span className="font-mono font-medium text-ink">
                    {formatCurrency(trajSpot)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-3">Notional</span>
                  <span className="font-mono text-ink">
                    {formatCurrency(trajNotional)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-3">Protocol Fee (0.25%)</span>
                  <span className="font-mono text-ink-2">
                    {formatCurrency(trajFee)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-rule pt-1.5">
                  <span className="font-medium text-ink">Total</span>
                  <span className="font-mono font-semibold text-ink">
                    {formatCurrency(trajTotalDebit)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={
                  trajUnits < 1 ||
                  (trajAction === "Buy"
                    ? trajTotalDebit > cashBalance
                    : !trajPosition || trajPosition.units < 1)
                }
                className="h-9 w-full rounded-md bg-ink text-[13px] font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-40 cursor-pointer"
              >
                {trajAction} {trajUnits} {person.trajectory.ticker}
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  )
}
