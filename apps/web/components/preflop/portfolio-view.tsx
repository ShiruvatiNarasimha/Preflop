"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowUpRight, RotateCcw, Sparkles } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { PortfolioAllocationChart, PortfolioEquityChart } from "./charts"
import {
  PERSON_PROFILES,
  formatCurrency,
  getPersonBySlug,
} from "./market-catalog"
import {
  BarList,
  PageBody,
  PageHeader,
  Panel,
  PanelHeader,
  Pill,
  StatCell,
} from "./primitives"
import { usePortfolioValuation, usePreflop } from "./store"

type PortfolioTab = "positions" | "fills" | "watchlist" | "drafts"

export function PortfolioView() {
  const {
    user,
    cashBalance,
    milestonePositions,
    trajectoryPositions,
    fills,
    drafts,
    getMilestoneYesCents,
    getTrajectoryPrice,
    sellMilestone,
    sellTrajectoryUnits,
    resetAccount,
    openOnboarding,
  } = usePreflop()

  const {
    milestoneValue,
    trajectoryValue,
    positionsValue,
    unrealizedPnl,
    realizedPnl,
    totalEquity,
    netPnl,
  } = usePortfolioValuation()

  const [tab, setTab] = React.useState<PortfolioTab>("positions")

  const totalPnlPct = (netPnl / 100_000) * 100
  const openPositionsCount =
    milestonePositions.length + trajectoryPositions.length
  const safeTotal = Math.max(1, cashBalance + milestoneValue + trajectoryValue)

  const equityData = React.useMemo(() => {
    const start = 100_000
    const diff = totalEquity - start
    const labels = [
      "09:00",
      "10:00",
      "11:00",
      "12:00",
      "13:00",
      "14:00",
      "15:00",
      "16:00",
      "Now",
    ]
    const weights = [0, 0.08, 0.22, 0.17, 0.42, 0.56, 0.74, 0.88, 1]
    return labels.map((label, i) => ({
      label,
      equity: Number((start + diff * weights[i]!).toFixed(2)),
    }))
  }, [totalEquity])

  const followedPeople = React.useMemo(
    () => PERSON_PROFILES.filter((p) => user.watchlist.includes(p.slug)),
    [user.watchlist]
  )

  return (
    <PageBody>
      <PageHeader
        eyebrow="Account & Positions · Simulated $100K Paper Desk"
        title="Portfolio & Fill Ledger"
        description="Live mark-to-market desk equity, capital allocation across cash, binary milestones, and perpetual Trajectory Units, plus auditable fill history."
        actions={
          <>
            {!user.onboarded ? (
              <button
                type="button"
                onClick={() => openOnboarding("back")}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-ink px-3.5 text-[13px] font-medium text-paper transition-opacity hover:opacity-90 cursor-pointer"
              >
                <Sparkles className="size-3.5" strokeWidth={1.75} />
                Personalize Account
              </button>
            ) : null}
            <button
              type="button"
              onClick={resetAccount}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-rule-strong bg-paper-raised px-3 text-[13px] text-ink-2 transition-colors hover:border-ink-3 hover:text-ink cursor-pointer"
            >
              <RotateCcw className="size-3.5" strokeWidth={1.75} />
              Reset $100K
            </button>
          </>
        }
      />

      {/* Exact Cityverse Hairline KPI Strip */}
      <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-rule bg-rule sm:grid-cols-3 lg:grid-cols-6">
        <StatCell
          label="Total Equity"
          value={formatCurrency(totalEquity)}
          note={`${netPnl >= 0 ? "+" : ""}${totalPnlPct.toFixed(2)}% vs $100K`}
        />
        <StatCell
          label="Cash Available"
          value={formatCurrency(cashBalance)}
          note={`${((cashBalance / safeTotal) * 100).toFixed(1)}% buying power`}
        />
        <StatCell
          label="Positions Value"
          value={formatCurrency(positionsValue)}
          note={`${openPositionsCount} active positions`}
        />
        <StatCell
          label="Net Session P&L"
          value={`${netPnl >= 0 ? "+" : ""}${formatCurrency(netPnl)}`}
          note="Realized + unrealized"
          tone={netPnl > 0 ? "ok" : netPnl < 0 ? "signal" : "default"}
        />
        <StatCell
          label="Unrealized P&L"
          value={`${unrealizedPnl >= 0 ? "+" : ""}${formatCurrency(unrealizedPnl)}`}
          note="Open mark-to-market"
          tone={unrealizedPnl > 0 ? "ok" : unrealizedPnl < 0 ? "signal" : "default"}
        />
        <StatCell
          label="Realized P&L"
          value={`${realizedPnl >= 0 ? "+" : ""}${formatCurrency(realizedPnl)}`}
          note={`${fills.length} total fills`}
          tone={realizedPnl > 0 ? "ok" : realizedPnl < 0 ? "signal" : "default"}
        />
      </div>

      {/* Analytics Row: Equity Curve + Allocation Panel */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[1.55fr_1fr]">
        <Panel>
          <PanelHeader
            title="Account Equity Curve"
            meta="Mark-to-market vs $100,000 baseline"
            action={<Pill tone="ok">Live MTM</Pill>}
          />
          <div className="p-4">
            <PortfolioEquityChart data={equityData} />
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="Capital Allocation"
            meta="Cash · Binary Milestones · Trajectory Units"
          />
          <div className="flex flex-col items-center gap-4 p-4 sm:flex-row lg:flex-col xl:flex-row">
            <div className="shrink-0">
              <PortfolioAllocationChart
                cash={cashBalance}
                milestones={milestoneValue}
                trajectory={trajectoryValue}
              />
            </div>
            <div className="w-full">
              <BarList
                max={safeTotal}
                format={(v) => formatCurrency(v, 0)}
                color="var(--viz-1)"
                items={[
                  {
                    label: "Cash Available",
                    value: cashBalance,
                    detail: `${((cashBalance / safeTotal) * 100).toFixed(0)}%`,
                  },
                  {
                    label: "Milestones",
                    value: milestoneValue,
                    detail: `${((milestoneValue / safeTotal) * 100).toFixed(0)}%`,
                    highlight: true,
                  },
                  {
                    label: "Trajectory Units",
                    value: trajectoryValue,
                    detail: `${((trajectoryValue / safeTotal) * 100).toFixed(0)}%`,
                  },
                ]}
              />
            </div>
          </div>
        </Panel>
      </div>

      {/* Auditable Ledger Tabs Panel */}
      <Panel className="mt-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                {
                  id: "positions",
                  label: `Open Positions (${openPositionsCount})`,
                },
                { id: "fills", label: `Fill Ledger (${fills.length})` },
                {
                  id: "watchlist",
                  label: `Watchlist (${followedPeople.length})`,
                },
                { id: "drafts", label: `Saved Drafts (${drafts.length})` },
              ] as { id: PortfolioTab; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "h-7 rounded-md px-2.5 text-xs transition-colors cursor-pointer",
                  tab === item.id
                    ? "bg-ink font-medium text-paper"
                    : "text-ink-2 hover:bg-paper-sunken hover:text-ink"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <Link
            href="/markets"
            className="inline-flex h-7 items-center gap-1 rounded-md border border-rule bg-paper px-2.5 font-mono text-[11px] text-ink-2 hover:border-rule-strong hover:text-ink"
          >
            <span>Browse Markets</span>
            <ArrowUpRight className="size-3" />
          </Link>
        </div>

        {tab === "positions" ? (
          openPositionsCount === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="font-mono text-xs text-ink-3">
                No open milestone contracts or Trajectory Units yet.
              </p>
              <Link
                href="/markets"
                className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-md bg-ink px-3.5 text-xs font-medium text-paper hover:opacity-90"
              >
                Explore Live Markets
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-rule bg-paper font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                    <th className="py-2.5 pr-3 pl-4">Instrument</th>
                    <th className="px-3 py-2.5">Side</th>
                    <th className="px-3 py-2.5 text-right">Qty</th>
                    <th className="px-3 py-2.5 text-right">Avg / Mark</th>
                    <th className="px-3 py-2.5 text-right">Value</th>
                    <th className="px-3 py-2.5 text-right">Unrealized</th>
                    <th className="py-2.5 pr-4 pl-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule bg-paper-raised tabular-nums">
                  {milestonePositions.map((pos) => {
                    const yesCents = getMilestoneYesCents(
                      pos.milestoneId,
                      pos.avgPriceCents
                    )
                    const markCents =
                      pos.side === "Yes" ? yesCents : 100 - yesCents
                    const value = pos.contracts * (markCents / 100)
                    const pnl = value - pos.totalCost

                    return (
                      <tr key={pos.key} className="hover:bg-paper/75">
                        <td className="py-3 pr-3 pl-4">
                          <Link
                            href={`/person/${pos.personSlug}?milestone=${pos.milestoneId}`}
                            className="font-medium text-ink hover:text-signal"
                          >
                            {pos.milestoneTitle}
                          </Link>
                          <p className="font-mono text-[11px] text-ink-3">
                            {pos.personName}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <Pill tone={pos.side === "Yes" ? "ok" : "signal"}>
                            {pos.side}
                          </Pill>
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-xs text-ink">
                          {pos.contracts.toLocaleString()}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-xs text-ink-2">
                          {pos.avgPriceCents}¢ →{" "}
                          <span className="font-medium text-ink">
                            {markCents}¢
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-xs font-medium text-ink">
                          {formatCurrency(value)}
                        </td>
                        <td
                          className={cn(
                            "px-3 py-3 text-right font-mono text-xs font-medium",
                            pnl >= 0 ? "text-ok" : "text-signal"
                          )}
                        >
                          {pnl >= 0 ? "+" : ""}
                          {formatCurrency(pnl)}
                        </td>
                        <td className="py-3 pr-4 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => sellMilestone(pos.key)}
                            className="h-7 rounded border border-rule-strong bg-paper px-2.5 font-mono text-[11px] text-ink-2 hover:border-signal hover:text-signal cursor-pointer"
                          >
                            Close All
                          </button>
                        </td>
                      </tr>
                    )
                  })}

                  {trajectoryPositions.map((tp) => {
                    const person = getPersonBySlug(tp.personSlug)
                    const spot = getTrajectoryPrice(
                      tp.personSlug,
                      person?.trajectory.spotPrice ?? tp.avgPrice
                    )
                    const value = tp.units * spot
                    const pnl = value - tp.totalCost

                    return (
                      <tr key={tp.personSlug} className="hover:bg-paper/75">
                        <td className="py-3 pr-3 pl-4">
                          <Link
                            href={`/person/${tp.personSlug}?view=trajectory`}
                            className="font-medium text-ink hover:text-signal"
                          >
                            {tp.ticker} Trajectory Unit
                          </Link>
                          <p className="font-mono text-[11px] text-ink-3">
                            {tp.personName}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <Pill tone="neutral">Perpetual</Pill>
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-xs text-ink">
                          {tp.units.toLocaleString()}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-xs text-ink-2">
                          {formatCurrency(tp.avgPrice)} →{" "}
                          <span className="font-medium text-ink">
                            {formatCurrency(spot)}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-xs font-medium text-ink">
                          {formatCurrency(value)}
                        </td>
                        <td
                          className={cn(
                            "px-3 py-3 text-right font-mono text-xs font-medium",
                            pnl >= 0 ? "text-ok" : "text-signal"
                          )}
                        >
                          {pnl >= 0 ? "+" : ""}
                          {formatCurrency(pnl)}
                        </td>
                        <td className="py-3 pr-4 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => sellTrajectoryUnits(tp.personSlug)}
                            className="h-7 rounded border border-rule-strong bg-paper px-2.5 font-mono text-[11px] text-ink-2 hover:border-signal hover:text-signal cursor-pointer"
                          >
                            Sell All
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : tab === "fills" ? (
          fills.length === 0 ? (
            <div className="px-6 py-12 text-center font-mono text-xs text-ink-3">
              No executed trades yet. Place a simulated order on any market.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-rule bg-paper font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                    <th className="py-2.5 pr-3 pl-4">Time</th>
                    <th className="px-3 py-2.5">Instrument</th>
                    <th className="px-3 py-2.5">Action</th>
                    <th className="px-3 py-2.5 text-right">Qty</th>
                    <th className="px-3 py-2.5 text-right">Price</th>
                    <th className="px-3 py-2.5 text-right">Notional</th>
                    <th className="py-2.5 pr-4 pl-3 text-right">Fee</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule bg-paper-raised tabular-nums">
                  {fills.map((f) => (
                    <tr key={f.id} className="hover:bg-paper/75">
                      <td className="py-2.5 pr-3 pl-4 font-mono text-[11px] text-ink-3">
                        {f.timestamp}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="font-medium text-ink">
                          {f.instrument}
                        </span>
                        <span className="ml-2 font-mono text-[11px] text-ink-3">
                          {f.personName}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <Pill tone={f.action === "Buy" ? "ok" : "signal"}>
                          {f.action} {f.side}
                        </Pill>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs text-ink">
                        {f.quantity.toLocaleString()}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs text-ink">
                        {f.priceDisplay}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs font-medium text-ink">
                        {formatCurrency(f.notional)}
                      </td>
                      <td className="py-2.5 pr-4 pl-3 text-right font-mono text-xs text-ink-3">
                        {formatCurrency(f.fee)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : tab === "watchlist" ? (
          <div className="divide-y divide-rule">
            {followedPeople.map((p) => {
              const lead = p.milestones[0]!
              const yes = getMilestoneYesCents(lead.id, lead.baseYesCents)
              const spot = getTrajectoryPrice(p.slug, p.trajectory.spotPrice)
              return (
                <div
                  key={p.slug}
                  className="flex items-center justify-between gap-4 px-4 py-3 text-[13px] hover:bg-paper/75"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/person/${p.slug}`}
                      className="font-medium text-ink hover:text-signal"
                    >
                      {p.name}
                    </Link>
                    <p className="truncate font-mono text-[11px] text-ink-3">
                      {p.company} · {lead.title}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 font-mono text-xs tabular-nums">
                    <span className="text-ink-2">{formatCurrency(spot)}</span>
                    <Pill tone="ok">{yes}¢ Yes</Pill>
                    <Link
                      href={`/person/${p.slug}`}
                      className="inline-flex h-7 items-center gap-1 rounded border border-rule bg-paper px-2 text-[11px] text-ink-2 hover:border-rule-strong hover:text-ink"
                    >
                      Open
                      <ArrowUpRight className="size-3" />
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        ) : drafts.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="font-mono text-xs text-ink-3">
              No saved Covenant or Direct Listing term sheet drafts yet.
            </p>
            <Link
              href="/raise"
              className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-md bg-ink px-3.5 text-xs font-medium text-paper hover:opacity-90"
            >
              Open Raise Studio
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-rule">
            {drafts.map((d) => (
              <div
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[13px]"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-ink">
                      {d.projectTitle}
                    </span>
                    <Pill tone={d.mode === "covenant" ? "signal" : "neutral"}>
                      {d.mode === "covenant" ? "Covenant" : "Direct List"}
                    </Pill>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-ink-3">
                    {d.builderName} · Saved {d.createdAt} · Retained{" "}
                    {d.retainedPct}%
                  </p>
                </div>
                {d.raiseAmount ? (
                  <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                    {formatCurrency(d.raiseAmount, 0)}
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Panel>
    </PageBody>
  )
}
