"use client"

import * as React from "react"
import {
  CheckCircle2,
  QrCode,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { Dot, Pill } from "@/components/preflop/primitives"
import type { BoothIssuer, BoothStateSnapshot } from "@/lib/booth/booth-types"

/**
 * High-precision interactive SVG probability curve with opening-bell baseline and hover scrub.
 */
function FloorProbabilityCurve({
  points,
  openCents,
  positive,
}: {
  points: number[]
  openCents: number
  positive: boolean
}) {
  const gradId = React.useId()
  const containerRef = React.useRef<HTMLDivElement | null>(null)
  const [width, setWidth] = React.useState<number>(760)
  const [hoverIdx, setHoverIdx] = React.useState<number | null>(null)

  React.useEffect(() => {
    const el = containerRef.current
    if (!el || typeof ResizeObserver === "undefined") return
    const measure = () => {
      const w = Math.round(el.getBoundingClientRect().width)
      if (w > 120) setWidth(w)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const height = 124
  const padX = 4
  const padY = 12

  const allVals = [...points, openCents]
  const min = Math.max(2, Math.min(...allVals) - 5)
  const max = Math.min(98, Math.max(...allVals) + 5)
  const span = Math.max(6, max - min)

  const toY = (v: number) =>
    height - padY - ((v - min) / span) * (height - padY * 2)

  const coords = points.map((v, i) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (i / (points.length - 1)) * (width - padX * 2)
    return { x, y: toY(v), v }
  })

  const lineD = coords
    .map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(" ")
  const last = coords[coords.length - 1]!
  const first = coords[0]!
  const areaD = `${lineD} L${last.x.toFixed(1)},${height - 2} L${first.x.toFixed(1)},${height - 2} Z`
  const openY = toY(openCents)

  const strokeColor = positive ? "var(--ok)" : "var(--signal)"
  const activePt = hoverIdx !== null ? coords[hoverIdx] ?? last : last

  return (
    <div ref={containerRef} className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="block h-[124px] w-full overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
          const idx = Math.round(relX * (points.length - 1))
          setHoverIdx(idx)
        }}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity={0.14} />
            <stop offset="100%" stopColor={strokeColor} stopOpacity={0.0} />
          </linearGradient>
        </defs>

        {/* Subtle horizontal reference rules */}
        {[0.2, 0.5, 0.8].map((ratio) => {
          const y = padY + ratio * (height - padY * 2)
          return (
            <line
              key={ratio}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="var(--rule)"
              strokeWidth={1}
            />
          )
        })}

        {/* Opening bell dashed reference line */}
        <line
          x1={padX}
          x2={width - padX}
          y1={openY}
          y2={openY}
          stroke="var(--rule-strong)"
          strokeDasharray="3 3"
          strokeWidth={1}
        />

        {/* Probability area & crisp trajectory stroke */}
        <path d={areaD} fill={`url(#${gradId})`} />
        <path
          d={lineD}
          fill="none"
          stroke={strokeColor}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Hover scrub hairline */}
        {hoverIdx !== null ? (
          <line
            x1={activePt.x}
            x2={activePt.x}
            y1={6}
            y2={height - 4}
            stroke="var(--ink-3)"
            strokeDasharray="2 2"
            strokeWidth={1}
          />
        ) : null}

        {/* Active data point */}
        <circle
          cx={activePt.x}
          cy={activePt.y}
          r={4}
          fill="var(--paper-raised)"
          stroke={strokeColor}
          strokeWidth={2}
        />
      </svg>

      <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-ink-3 tabular-nums">
        <span>09:40 EST OPEN · {openCents}¢</span>
        <span>
          {hoverIdx !== null
            ? `TICK ${hoverIdx + 1}/${points.length} · ${activePt.v}¢`
            : `LIVE CLEARING · ${last.v}¢`}
        </span>
      </div>
    </div>
  )
}

function RowSparkline({
  points,
  positive,
}: {
  points: number[]
  positive: boolean
}) {
  const w = 78
  const h = 22
  if (points.length < 2) return null
  const min = Math.min(...points) - 1
  const max = Math.max(...points) + 1
  const span = Math.max(1, max - min)
  const d = points
    .map((v, i) => {
      const x = (i / (points.length - 1)) * w
      const y = h - ((v - min) / span) * (h - 4) - 2
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(" ")

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <path
        d={d}
        fill="none"
        stroke={positive ? "var(--ok)" : "var(--signal)"}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

interface FloorDeskMatrixProps {
  state: BoothStateSnapshot
  selectedIssuer: BoothIssuer
  onSelectIssuer: (slug: string) => void
  onArmSide: (slug: string, side: "YES" | "NO") => void
  flashMap: Record<string, "up" | "down">
}

export function FloorDeskMatrix({
  state,
  selectedIssuer,
  onSelectIssuer,
  onArmSide,
  flashMap,
}: FloorDeskMatrixProps) {
  const selectedIndex = state.issuers.findIndex(
    (i) => i.slug === selectedIssuer.slug
  )
  const deskNum = String((selectedIndex >= 0 ? selectedIndex : 0) + 1).padStart(
    2,
    "0"
  )
  const deltaOpen = selectedIssuer.yesCents - selectedIssuer.openYesCents
  const payoutMult = (100 / Math.max(8, selectedIssuer.yesCents)).toFixed(2)
  const spotDeltaPct =
    ((selectedIssuer.spotPrice - selectedIssuer.openSpotPrice) /
      Math.max(1, selectedIssuer.openSpotPrice)) *
    100

  return (
    <div className="flex min-w-0 flex-col">
      {/* 1. Featured Active Desk Spotlight */}
      <div className="border-b border-rule bg-paper-raised px-5 py-5 sm:px-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10.5px] tracking-[0.08em] text-ink-3 uppercase">
              Desk {deskNum} · {selectedIssuer.neighborhood}
            </span>
            <Pill tone="muted">{selectedIssuer.category}</Pill>
            {selectedIssuer.isWalkUpIpo ? (
              <Pill tone="signal">Walk-Up Listing</Pill>
            ) : null}
          </div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-ink-3">
            <ShieldCheck className="size-3.5 text-ok" strokeWidth={1.75} />
            {selectedIssuer.waiverSignedAt}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="flex items-baseline gap-2.5">
              <h2 className="font-serif text-[1.5rem] leading-[1.15] tracking-[-0.015em] text-ink sm:text-[1.75rem]">
                {selectedIssuer.name}
              </h2>
              <span className="font-mono text-xs font-medium text-ink-3">
                {selectedIssuer.ticker}
              </span>
            </div>
            <p className="mt-1 text-[13px] text-ink-2">
              {selectedIssuer.roleLine}
            </p>

            <blockquote className="mt-3.5 border-l-2 border-ink pl-3.5">
              <p className="font-serif text-[1.12rem] leading-snug text-ink italic">
                &ldquo;{selectedIssuer.milestoneTitle}&rdquo;
              </p>
              <p className="mt-1 font-mono text-[10.5px] text-ink-3">
                Oracle: {selectedIssuer.verificationSource} · Resolves in{" "}
                {selectedIssuer.closesIn}
              </p>
            </blockquote>
          </div>

          {/* Right Quote Readout */}
          <div className="flex items-end justify-between border-t border-rule pt-3 lg:col-span-5 lg:justify-end lg:border-t-0 lg:pt-0">
            <div className="lg:text-right">
              <p className="font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                Implied Yes Clearing
              </p>
              <div className="mt-1 flex items-baseline gap-2 lg:justify-end tabular-nums">
                <span className="font-mono text-[2.25rem] leading-none font-semibold tracking-[-0.03em] text-ink">
                  {selectedIssuer.yesCents}¢
                </span>
                <span
                  className={cn(
                    "font-mono text-xs font-medium",
                    deltaOpen >= 0 ? "text-ok" : "text-signal"
                  )}
                >
                  {deltaOpen >= 0 ? `+${deltaOpen}¢` : `${deltaOpen}¢`} today
                </span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-ink-3 tabular-nums">
                {payoutMult}× binary $1.00 payout · {selectedIssuer.backersCount}{" "}
                floor backers
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Intraday Probability Curve */}
        <div className="mt-4">
          <FloorProbabilityCurve
            points={selectedIssuer.sparkline}
            openCents={selectedIssuer.openYesCents}
            positive={deltaOpen >= 0}
          />
        </div>

        {/* 4-Cell Hairline Instrument Strip */}
        <div className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-rule bg-rule sm:grid-cols-4">
          <div className="bg-paper px-3 py-2">
            <p className="font-mono text-[9.5px] tracking-[0.07em] text-ink-3 uppercase">
              Physical Presence
            </p>
            <p className="mt-0.5 text-xs font-medium text-ink">
              {selectedIssuer.boothProp}
            </p>
          </div>
          <div className="bg-paper px-3 py-2">
            <p className="font-mono text-[9.5px] tracking-[0.07em] text-ink-3 uppercase">
              Trajectory Unit
            </p>
            <p className="mt-0.5 font-mono text-xs font-medium text-ink tabular-nums">
              ${selectedIssuer.spotPrice.toFixed(2)}{" "}
              <span className={spotDeltaPct >= 0 ? "text-ok" : "text-signal"}>
                ({spotDeltaPct >= 0 ? "+" : ""}
                {spotDeltaPct.toFixed(1)}%)
              </span>
            </p>
          </div>
          <div className="bg-paper px-3 py-2">
            <p className="font-mono text-[9.5px] tracking-[0.07em] text-ink-3 uppercase">
              Conviction Index
            </p>
            <p className="mt-0.5 font-mono text-xs font-medium text-ink tabular-nums">
              {selectedIssuer.convictionScore} / 100 · Cap ≤
              {selectedIssuer.incomeCapPct}%
            </p>
          </div>
          <div className="bg-paper px-3 py-2">
            <p className="font-mono text-[9.5px] tracking-[0.07em] text-ink-3 uppercase">
              Floor Demo Volume
            </p>
            <p className="mt-0.5 font-mono text-xs font-medium text-ink tabular-nums">
              ${selectedIssuer.volumeCredits.toLocaleString()} credits
            </p>
          </div>
        </div>
      </div>

      {/* 2. Precision Floor Roster Matrix (Exact Editorial Table Grammar) */}
      <div className="border-b border-rule bg-paper-raised">
        <div className="flex items-center justify-between border-b border-rule px-5 py-2.5 sm:px-7">
          <div className="flex items-center gap-2">
            <Dot tone="ok" live />
            <span className="font-mono text-[10.5px] tracking-[0.08em] text-ink-3 uppercase">
              Active Walk-Up Issuers ({state.issuers.length} Desks)
            </span>
          </div>
          <span className="font-mono text-[10.5px] text-ink-3">
            Select row to inspect or quote Yes / No
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-rule bg-paper font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                <th className="py-2.5 pr-3 pl-5 font-normal sm:pl-7">
                  Desk · Issuer
                </th>
                <th className="hidden px-3 py-2.5 font-normal md:table-cell">
                  Verifiable Milestone
                </th>
                <th className="hidden px-3 py-2.5 font-normal lg:table-cell">
                  Intraday
                </th>
                <th className="py-2.5 pr-5 pl-3 text-right font-normal sm:pr-7">
                  Floor Quote
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule text-[13px]">
              {state.issuers.map((issuer, idx) => {
                const isSelected = issuer.slug === selectedIssuer.slug
                const flash = flashMap[issuer.slug]
                const d = issuer.yesCents - issuer.openYesCents
                const noCents = 100 - issuer.yesCents

                return (
                  <tr
                    key={issuer.slug}
                    onClick={() => onSelectIssuer(issuer.slug)}
                    className={cn(
                      "cursor-pointer transition-colors duration-300",
                      isSelected
                        ? "bg-paper-sunken/85"
                        : "hover:bg-paper/80",
                      flash === "up" && "bg-ok/12",
                      flash === "down" && "bg-signal-soft"
                    )}
                  >
                    <td className="py-3.5 pr-3 pl-5 align-middle sm:pl-7">
                      <div className="flex items-center gap-3">
                        <span className="w-4 shrink-0 font-mono text-[10.5px] text-ink-3 tabular-nums">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span
                          className={cn(
                            "inline-flex size-8 shrink-0 items-center justify-center rounded-md border font-mono text-[11px] font-medium transition-colors",
                            isSelected
                              ? "border-ink bg-ink text-paper"
                              : "border-rule bg-paper text-ink"
                          )}
                        >
                          {issuer.initials}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-ink">
                              {issuer.name}
                            </span>
                            <span className="font-mono text-[11px] text-ink-3">
                              {issuer.ticker}
                            </span>
                            {issuer.isWalkUpIpo ? (
                              <Pill tone="signal">New</Pill>
                            ) : null}
                          </div>
                          <p className="mt-0.5 text-xs text-ink-3">
                            {issuer.roleLine}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="hidden px-3 py-3.5 align-middle md:table-cell">
                      <p className="text-[13px] leading-snug text-ink">
                        {issuer.milestoneTitle}
                      </p>
                      <p className="mt-0.5 font-mono text-[10.5px] text-ink-3 whitespace-nowrap tabular-nums">
                        {issuer.closesIn} · $
                        {(issuer.volumeCredits / 1000).toFixed(1)}K vol ·{" "}
                        {issuer.backersCount} backers
                      </p>
                    </td>

                    <td className="hidden px-3 py-3.5 align-middle lg:table-cell">
                      <div className="flex items-center gap-2.5">
                        <RowSparkline
                          points={issuer.sparkline}
                          positive={d >= 0}
                        />
                        <span
                          className={cn(
                            "font-mono text-[11px] tabular-nums",
                            d >= 0 ? "text-ok" : "text-signal"
                          )}
                        >
                          {d >= 0 ? `+${d}¢` : `${d}¢`}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 pr-5 pl-3 text-right align-middle sm:pr-7">
                      <div className="inline-flex items-center gap-1.5 tabular-nums">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onArmSide(issuer.slug, "YES")
                          }}
                          className="inline-flex h-7 items-center gap-1 rounded border border-ok/35 bg-ok/10 px-2.5 font-mono text-[11px] font-medium text-ok transition-colors hover:bg-ok hover:text-paper cursor-pointer"
                        >
                          <span>Yes</span>
                          <span>{issuer.yesCents}¢</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onArmSide(issuer.slug, "NO")
                          }}
                          className="inline-flex h-7 items-center gap-1 rounded border border-signal/30 bg-signal-soft px-2.5 font-mono text-[11px] font-medium text-signal transition-colors hover:bg-signal hover:text-paper cursor-pointer"
                        >
                          <span>No</span>
                          <span>{noCents}¢</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. Bottom Hairline Split: Live Sidewalk Execution Tape & Floor Leaderboard */}
      <div className="grid grid-cols-1 gap-px bg-rule lg:grid-cols-2">
        {/* Live Sidewalk Fill Ledger */}
        <div className="bg-paper-raised">
          <div className="flex h-10 items-center justify-between border-b border-rule px-5 sm:px-7">
            <span className="font-mono text-[10.5px] tracking-[0.08em] text-ink-3 uppercase">
              Sidewalk Execution Tape
            </span>
            <span className="font-mono text-[10px] text-ink-3 whitespace-nowrap tabular-nums">
              {state.metrics.totalTrades} fills
            </span>
          </div>
          <ul className="divide-y divide-rule">
            {state.recentTrades.slice(0, 5).map((fill) => (
              <li
                key={fill.id}
                onClick={() => onSelectIssuer(fill.issuerSlug)}
                className="flex cursor-pointer items-center justify-between gap-2 px-5 py-2.5 text-xs transition-colors hover:bg-paper sm:px-7 tabular-nums"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <Pill
                    tone={
                      fill.side === "NO"
                        ? "signal"
                        : fill.side === "UNITS"
                          ? "neutral"
                          : "ok"
                    }
                  >
                    {fill.side}
                  </Pill>
                  <span className="font-mono font-medium text-ink">
                    {fill.ticker}
                  </span>
                  <span className="truncate text-ink-3">
                    {fill.traderHandle}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2.5 font-mono text-[11px]">
                  <span className="font-medium text-ink">
                    {fill.priceDisplay}
                  </span>
                  <span className="text-ink-3">${fill.stakeCredits}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Top Street Person-Traders Leaderboard */}
        <div className="bg-paper-raised">
          <div className="flex h-10 items-center justify-between border-b border-rule px-5 sm:px-6">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] tracking-[0.08em] text-ink-3 whitespace-nowrap uppercase">
              <Trophy className="size-3 shrink-0 text-ink-3" strokeWidth={1.75} />
              Floor Backer Standings
            </span>
            <span className="font-mono text-[10px] text-ok whitespace-nowrap">
              $1K grant · ✓ waitlist
            </span>
          </div>
          <ul className="divide-y divide-rule">
            {state.leaderboard.slice(0, 5).map((entry, idx) => (
              <li
                key={entry.id}
                className="flex items-center justify-between gap-2 px-5 py-2.5 text-xs sm:px-6 tabular-nums"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="w-4 font-mono text-[10.5px] text-ink-3">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="truncate font-medium text-ink">
                    {entry.handle}
                  </span>
                  {entry.joinedWaitlist ? (
                    <CheckCircle2
                      className="size-3.5 shrink-0 text-ok"
                      strokeWidth={1.75}
                    />
                  ) : null}
                  <span className="font-mono text-[10.5px] text-ink-3">
                    {entry.topPickTicker}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2 font-mono text-[11px]">
                  <span className="font-medium text-ink">
                    ${entry.equityCredits.toLocaleString()}
                  </span>
                  <span className="text-ok">+{entry.pnlPct.toFixed(1)}%</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
