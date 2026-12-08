"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowUpRight,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  Plus,
  Radio,
  ShieldCheck,
  Sun,
} from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { PreflopWordmark } from "@/components/preflop/brand-marks"
import type { BoothIssuer, BoothStateSnapshot } from "@/lib/booth/booth-types"
import { BoothQrCode } from "./booth-qr"

/**
 * Dual-series YES / NO intraday probability stage chart for the 55" Hero Podium.
 * Uses ResizeObserver so strokes, parity gridlines, and endpoint beacons render
 * 100% edge-to-edge with zero letterboxing or aspect distortion.
 */
function PodiumStageChart({
  points,
  openCents,
  dusk,
}: {
  points: number[]
  openCents: number
  dusk: boolean
}) {
  const gradId = React.useId()
  const wrapRef = React.useRef<HTMLDivElement | null>(null)
  const [width, setWidth] = React.useState<number>(620)

  React.useEffect(() => {
    const el = wrapRef.current
    if (!el || typeof ResizeObserver === "undefined") return
    const update = () => {
      const w = Math.round(el.getBoundingClientRect().width)
      if (w > 140) setWidth(w)
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const height = 168
  const padL = 32
  const padR = 10
  const padY = 14
  const plotW = Math.max(80, width - padL - padR)
  const plotH = height - padY * 2

  // Fixed 0..100 probability scale so dual YES and NO (100 - YES) curves tell an instant visual story
  const toY = (cents: number) => {
    const clamped = Math.max(4, Math.min(96, cents))
    return padY + ((100 - clamped) / 100) * plotH
  }

  const series = points.length >= 2 ? points : [openCents, openCents]
  const yesCoords = series.map((v, idx) => ({
    x: padL + (idx / (series.length - 1)) * plotW,
    y: toY(v),
    v,
  }))
  const noCoords = series.map((v, idx) => ({
    x: padL + (idx / (series.length - 1)) * plotW,
    y: toY(100 - v),
    v: 100 - v,
  }))

  const buildSmoothPath = (pts: { x: number; y: number }[]) => {
    if (pts.length < 2) return ""
    let d = `M${pts[0]!.x.toFixed(1)},${pts[0]!.y.toFixed(1)}`
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1]!
      const curr = pts[i]!
      const midX = ((prev.x + curr.x) / 2).toFixed(1)
      d += ` C${midX},${prev.y.toFixed(1)} ${midX},${curr.y.toFixed(1)} ${curr.x.toFixed(1)},${curr.y.toFixed(1)}`
    }
    return d
  }

  const yesPath = buildSmoothPath(yesCoords)
  const noPath = buildSmoothPath(noCoords)
  const firstYes = yesCoords[0]!
  const lastYes = yesCoords[yesCoords.length - 1]!
  const lastNo = noCoords[noCoords.length - 1]!
  const areaPath = `${yesPath} L${lastYes.x.toFixed(1)},${(height - padY).toFixed(1)} L${firstYes.x.toFixed(1)},${(height - padY).toFixed(1)} Z`

  const yesStroke = dusk ? "#5ec293" : "#246346"
  const noStroke = dusk ? "rgba(228,118,84,0.55)" : "rgba(179,58,25,0.45)"
  const gridStroke = dusk ? "rgba(255,255,255,0.07)" : "rgba(21,20,18,0.07)"
  const parityStroke = dusk ? "rgba(255,255,255,0.16)" : "rgba(21,20,18,0.16)"
  const axisText = dusk ? "#7c7c84" : "#78736a"

  return (
    <div ref={wrapRef} className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="block h-[168px] w-full overflow-visible"
        aria-label="Intraday Yes versus No probability chart"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor={yesStroke}
              stopOpacity={dusk ? 0.22 : 0.15}
            />
            <stop offset="100%" stopColor={yesStroke} stopOpacity={0} />
          </linearGradient>
        </defs>

        {/* 75c, 50c parity, 25c horizontal reference lines */}
        {[75, 50, 25].map((lvl) => {
          const y = toY(lvl)
          const isParity = lvl === 50
          return (
            <g key={lvl}>
              <text
                x={0}
                y={y + 3.5}
                fill={axisText}
                fontSize={9.5}
                fontFamily="var(--font-geist-mono), monospace"
              >
                {lvl}¢
              </text>
              <line
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke={isParity ? parityStroke : gridStroke}
                strokeDasharray={isParity ? "3 3" : undefined}
                strokeWidth={1}
              />
            </g>
          )
        })}

        {/* Implied NO counter-curve */}
        <path
          d={noPath}
          fill="none"
          stroke={noStroke}
          strokeWidth={1.5}
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        <circle cx={lastNo.x} cy={lastNo.y} r={2.5} fill={noStroke} />

        {/* Primary YES conviction curve + soft fill */}
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path
          d={yesPath}
          fill="none"
          stroke={yesStroke}
          strokeWidth={2.25}
          strokeLinecap="round"
        />
        <circle
          cx={lastYes.x}
          cy={lastYes.y}
          r={4.2}
          fill={dusk ? "#111114" : "#ffffff"}
          stroke={yesStroke}
          strokeWidth={2.25}
        />
      </svg>

      <div
        className={cn(
          "mt-1 flex items-center justify-between pl-8 font-mono text-[10px] tabular-nums",
          dusk ? "text-[#7c7c84]" : "text-[#78736a]"
        )}
      >
        <span>09:40 EST OPEN · {openCents}¢ YES</span>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-0.5 w-3"
              style={{ backgroundColor: yesStroke }}
            />
            YES {lastYes.v}¢
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-0.5 w-3 border-t border-dashed"
              style={{ borderColor: dusk ? "#e47654" : "#b33a19" }}
            />
            NO {lastNo.v}¢
          </span>
        </div>
      </div>
    </div>
  )
}

interface BoothJumbotronProps {
  state: BoothStateSnapshot
  origin: string
  selectedIssuer: BoothIssuer
  onSelectIssuer: (slug: string) => void
  flashMap: Record<string, "up" | "down">
  liveBanner: {
    kind: "trade" | "ipo"
    title: string
    subtitle: string
    accent: string
  } | null
  isFullscreen?: boolean
  onToggleFullscreen?: () => void
  onOpenIpoKiosk: () => void
  crowdSimActive: boolean
  onToggleCrowdSim: () => void
}

/**
 * 55-Inch Sidewalk Broadcast Board.
 *
 * Designed as an asymmetric Live Podium Stage (7 cols) + Floor Quote Ladder & Fixed-Height Feed (5 cols):
 * - Eliminates repetitive 6x QR barcode clutter in favor of ONE focal Podium QR Pass.
 * - Eliminates vertical layout jumps (0px CLS) by docking live order alerts inside a fixed-height status rail.
 * - Supports Daylight Sidewalk Paper (high-sun legibility & seamless AppShell harmony) and Dusk Carbon Slate.
 */
export function BoothJumbotron({
  state,
  origin,
  selectedIssuer,
  onSelectIssuer,
  flashMap,
  liveBanner,
  isFullscreen = false,
  onToggleFullscreen,
  onOpenIpoKiosk,
  crowdSimActive,
  onToggleCrowdSim,
}: BoothJumbotronProps) {
  const [surface, setSurface] = React.useState<"daylight" | "dusk">(() =>
    isFullscreen ? "dusk" : "daylight"
  )
  const [autoRotate, setAutoRotate] = React.useState<boolean>(true)
  const [pausedByHover, setPausedByHover] = React.useState<boolean>(false)

  const dusk = surface === "dusk"
  const visibleIssuers = state.issuers.slice(0, 6)
  const activeIdx = Math.max(
    0,
    visibleIssuers.findIndex((i) => i.slug === selectedIssuer.slug)
  )
  const podiumIssuer = visibleIssuers[activeIdx] ?? selectedIssuer

  // Gentle 7.5s podium spotlight rotation (pauses on hover or manual pause)
  React.useEffect(() => {
    if (!autoRotate || pausedByHover || visibleIssuers.length < 2) return
    const id = setInterval(() => {
      const next = visibleIssuers[(activeIdx + 1) % visibleIssuers.length]
      if (next) onSelectIssuer(next.slug)
    }, 7500)
    return () => clearInterval(id)
  }, [activeIdx, autoRotate, onSelectIssuer, pausedByHover, visibleIssuers])

  const yesCents = podiumIssuer.yesCents
  const noCents = 100 - yesCents
  const deltaOpen = yesCents - podiumIssuer.openYesCents
  const mult = (100 / Math.max(8, yesCents)).toFixed(2)
  const yesVol = Math.round(podiumIssuer.volumeCredits * (yesCents / 100))
  const noVol = Math.max(0, podiumIssuer.volumeCredits - yesVol)
  const podiumQrUrl = `${origin}/booth/scan/${podiumIssuer.slug}`
  const latestFill = state.recentTrades[0]

  return (
    <section
      aria-label="55-Inch Sidewalk Broadcast Board"
      onMouseEnter={() => setPausedByHover(true)}
      onMouseLeave={() => setPausedByHover(false)}
      className={cn(
        "flex flex-col overflow-hidden border transition-colors duration-300",
        dusk
          ? "border-[#232328] bg-[#0d0d10] text-[#f2f0ea]"
          : "border-rule-strong bg-paper-raised text-ink shadow-[0_1px_2px_rgba(21,20,18,0.04)]",
        isFullscreen ? "min-h-screen border-0 rounded-none" : "rounded-lg"
      )}
    >
      {/* 1. Top Broadcast Masthead (Single Clean Row) */}
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3 sm:px-6",
          dusk
            ? "border-[#232328] bg-[#111115]"
            : "border-rule bg-paper"
        )}
      >
        <div className="flex items-center gap-3">
          <PreflopWordmark
            className={cn("h-4", dusk ? "text-[#f2f0ea]" : "text-ink")}
          />
          <span
            className={cn(
              "hidden h-3.5 w-px sm:inline-block",
              dusk ? "bg-[#2a2a30]" : "bg-rule-strong"
            )}
          />
          <div
            className={cn(
              "flex items-center gap-2 font-mono text-[10.5px] tracking-[0.08em] uppercase",
              dusk ? "text-[#a0a0a8]" : "text-ink-2"
            )}
          >
            <span
              className={cn(
                "inline-block size-1.5 rounded-full live-dot",
                dusk ? "bg-[#5ec293] text-[#5ec293]" : "bg-ok text-ok"
              )}
            />
            <span>SoHo Sidewalk Broadcast · Broadway &amp; Prince</span>
          </div>
        </div>

        {/* Right Controls: Telemetry + Daylight/Dusk + Auto-Crowd + Fullscreen */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={cn(
              "hidden xl:flex items-center gap-3 rounded border px-3 py-1 font-mono text-[10.5px] tabular-nums",
              dusk
                ? "border-[#25252b] bg-[#0a0a0c] text-[#8d8d96]"
                : "border-rule bg-paper-raised text-ink-3"
            )}
          >
            <span>
              SCANS{" "}
              <strong className={dusk ? "text-[#f2f0ea]" : "text-ink"}>
                {state.metrics.qrScans}
              </strong>
            </span>
            <span className="opacity-35">/</span>
            <span>
              WAITLIST{" "}
              <strong className={dusk ? "text-[#5ec293]" : "text-ok"}>
                {state.metrics.waitlistSignups}
              </strong>
            </span>
            <span className="opacity-35">/</span>
            <span>
              VOL{" "}
              <strong className={dusk ? "text-[#f2f0ea]" : "text-ink"}>
                ${(state.metrics.totalDemoVolume / 1000).toFixed(1)}K
              </strong>
            </span>
          </div>

          {/* Daylight Paper vs Dusk Slate Surface Toggle */}
          <div
            className={cn(
              "inline-flex items-center rounded border p-0.5 font-mono text-[10px]",
              dusk
                ? "border-[#27272e] bg-[#16161b]"
                : "border-rule bg-paper-sunken"
            )}
          >
            <button
              type="button"
              onClick={() => setSurface("daylight")}
              className={cn(
                "inline-flex h-6 items-center gap-1 rounded-xs px-2 transition-colors cursor-pointer",
                !dusk
                  ? "bg-paper-raised font-medium text-ink shadow-2xs"
                  : "text-[#8d8d96] hover:text-[#f2f0ea]"
              )}
              title="High-contrast Daylight Paper mode for sunny sidewalk legibility"
            >
              <Sun className="size-3" />
              Day
            </button>
            <button
              type="button"
              onClick={() => setSurface("dusk")}
              className={cn(
                "inline-flex h-6 items-center gap-1 rounded-xs px-2 transition-colors cursor-pointer",
                dusk
                  ? "bg-[#26262e] font-medium text-[#f2f0ea]"
                  : "text-ink-3 hover:text-ink"
              )}
              title="Dusk Carbon broadcast mode for evening display"
            >
              <Moon className="size-3" />
              Dusk
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleCrowdSim}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded border px-2.5 font-mono text-[10.5px] tracking-[0.04em] uppercase transition-colors cursor-pointer",
              crowdSimActive
                ? dusk
                  ? "border-[#5ec293]/45 bg-[#5ec293]/12 text-[#5ec293]"
                  : "border-ok/40 bg-ok/10 font-medium text-ok"
                : dusk
                  ? "border-[#27272e] bg-[#16161b] text-[#c4c4cc] hover:text-white"
                  : "border-rule-strong bg-paper-raised text-ink-2 hover:text-ink"
            )}
          >
            <Radio className="size-3" />
            {crowdSimActive ? "Auto-Flow: On" : "Simulate Crowd"}
          </button>

          <button
            type="button"
            onClick={onOpenIpoKiosk}
            className={cn(
              "inline-flex h-7 items-center gap-1 rounded px-2.5 font-mono text-[10.5px] font-medium tracking-[0.04em] uppercase transition-opacity hover:opacity-90 cursor-pointer",
              dusk
                ? "bg-[#f2f0ea] text-[#0d0d10]"
                : "bg-ink text-paper"
            )}
          >
            <Plus className="size-3" />
            List Issuer
          </button>

          {onToggleFullscreen ? (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className={cn(
                "inline-flex size-7 items-center justify-center rounded border transition-colors cursor-pointer",
                dusk
                  ? "border-[#27272e] bg-[#16161b] text-[#c4c4cc] hover:text-white"
                  : "border-rule-strong bg-paper-raised text-ink-2 hover:text-ink"
              )}
              title={
                isFullscreen
                  ? "Return to Workspace"
                  : "Expand Full-Screen 55\" Display"
              }
            >
              {isFullscreen ? (
                <Minimize2 className="size-3.5" />
              ) : (
                <Maximize2 className="size-3.5" />
              )}
            </button>
          ) : null}
        </div>
      </div>

      {/* 2. Fixed-Height (0px CLS!) Live Clearing Status Ribbon */}
      <div
        className={cn(
          "flex h-9 items-center justify-between gap-4 border-b px-5 font-mono text-[11px] sm:px-6 tabular-nums",
          dusk
            ? "border-[#232328] bg-[#0a0a0d] text-[#9898a2]"
            : "border-rule bg-paper-sunken/65 text-ink-2"
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5 truncate">
          <span
            className={cn(
              "shrink-0 rounded px-1.5 py-0.5 text-[9.5px] font-semibold tracking-[0.08em] uppercase",
              liveBanner
                ? dusk
                  ? "bg-[#5ec293]/18 text-[#5ec293]"
                  : "bg-ok/12 text-ok"
                : dusk
                  ? "bg-white/[0.06] text-[#c4c4cc]"
                  : "bg-paper-raised text-ink-3 border border-rule"
            )}
          >
            {liveBanner ? "LIVE FILL" : "LAST CLEAR"}
          </span>
          <span
            className={cn(
              "truncate",
              dusk ? "text-[#e6e4de]" : "text-ink"
            )}
          >
            {liveBanner
              ? `${liveBanner.title} — ${liveBanner.subtitle}`
              : latestFill
                ? `${latestFill.traderHandle} backed ${latestFill.ticker} ${latestFill.side} @ ${latestFill.priceDisplay} ($${latestFill.stakeCredits} via ${latestFill.traderSource})`
                : "Floor 01 open · Scan podium QR to receive $1,000 exhibition credits"}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          className={cn(
            "hidden shrink-0 items-center gap-1.5 text-[10px] tracking-[0.06em] uppercase sm:inline-flex cursor-pointer",
            dusk
              ? "text-[#8d8d96] hover:text-[#f2f0ea]"
              : "text-ink-3 hover:text-ink"
          )}
        >
          {autoRotate ? (
            <>
              <Pause className="size-2.5" />
              Podium Cycle ({activeIdx + 1}/{visibleIssuers.length})
            </>
          ) : (
            <>
              <Play className="size-2.5" />
              Pinned Desk 0{activeIdx + 1}
            </>
          )}
        </button>
      </div>

      {/* 3. Asymmetric Broadcast Core: 7-Col Hero Podium Stage + 5-Col Floor Quote Ladder */}
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-12">
        {/* LEFT 7 COLUMNS: Monumental Hero Podium Spotlight (1 Focal QR Only!) */}
        <div
          className={cn(
            "flex flex-col justify-between p-6 sm:p-8 lg:col-span-7 lg:border-r",
            dusk ? "border-[#232328]" : "border-rule"
          )}
        >
          <div>
            {/* Podium Index Selector Pills */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "font-mono text-[10.5px] tracking-[0.08em] uppercase",
                    dusk ? "text-[#5ec293]" : "text-ok"
                  )}
                >
                  ● On The Podium · Desk 0{activeIdx + 1}
                </span>
                <span
                  className={cn(
                    "rounded border px-2 py-0.5 font-mono text-[10px] uppercase",
                    dusk
                      ? "border-[#282830] bg-[#16161b] text-[#b4b4be]"
                      : "border-rule bg-paper text-ink-3"
                  )}
                >
                  {podiumIssuer.category}
                </span>
              </div>

              {/* 6-Desk Step Indicators */}
              <div className="flex items-center gap-1">
                {visibleIssuers.map((item, i) => (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => onSelectIssuer(item.slug)}
                    aria-label={`Spotlight ${item.name}`}
                    className={cn(
                      "h-1.5 rounded-full transition-all cursor-pointer",
                      i === activeIdx
                        ? cn("w-6", dusk ? "bg-[#f2f0ea]" : "bg-ink")
                        : cn(
                            "w-2",
                            dusk
                              ? "bg-[#2c2c34] hover:bg-[#454550]"
                              : "bg-rule-strong hover:bg-ink-3"
                          )
                    )}
                  />
                ))}
              </div>
            </div>

            {/* Hero Name, Credential & Monumental Price Quote */}
            <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="min-w-0">
                <div className="flex items-baseline gap-3">
                  <h2
                    className={cn(
                      "font-serif text-[2.1rem] leading-[1.06] tracking-[-0.02em] sm:text-[2.55rem]",
                      dusk ? "text-[#f7f5f0]" : "text-ink"
                    )}
                  >
                    {podiumIssuer.name}
                  </h2>
                  <span
                    className={cn(
                      "font-mono text-sm font-medium",
                      dusk ? "text-[#9898a2]" : "text-ink-3"
                    )}
                  >
                    {podiumIssuer.ticker}
                  </span>
                </div>
                <p
                  className={cn(
                    "mt-1.5 text-[13.5px]",
                    dusk ? "text-[#b4b4be]" : "text-ink-2"
                  )}
                >
                  {podiumIssuer.roleLine}
                </p>
                <p
                  className={cn(
                    "mt-0.5 font-mono text-[11px]",
                    dusk ? "text-[#7c7c84]" : "text-ink-3"
                  )}
                >
                  {podiumIssuer.boothProp} · {podiumIssuer.waiverSignedAt}
                </p>
              </div>

              {/* Monumental Clearing Quote */}
              <div className="shrink-0 sm:text-right tabular-nums">
                <p
                  className={cn(
                    "font-mono text-[10px] tracking-[0.08em] uppercase",
                    dusk ? "text-[#8d8d96]" : "text-ink-3"
                  )}
                >
                  Implied Yes · {mult}× Payout
                </p>
                <div className="mt-1 flex items-baseline gap-2.5 sm:justify-end">
                  <span
                    className={cn(
                      "font-mono text-[3.25rem] leading-none font-semibold tracking-[-0.04em] sm:text-[3.75rem]",
                      dusk ? "text-[#f7f5f0]" : "text-ink"
                    )}
                  >
                    {yesCents}¢
                  </span>
                  <span
                    className={cn(
                      "font-mono text-sm font-semibold",
                      deltaOpen >= 0
                        ? dusk
                          ? "text-[#5ec293]"
                          : "text-ok"
                        : dusk
                          ? "text-[#e47654]"
                          : "text-signal"
                    )}
                  >
                    {deltaOpen >= 0 ? `+${deltaOpen}¢` : `${deltaOpen}¢`}
                  </span>
                </div>
              </div>
            </div>

            {/* Editorial Milestone Covenant */}
            <div
              className={cn(
                "mt-5 rounded-md border px-4 py-3",
                dusk
                  ? "border-[#232328] bg-[#131318]"
                  : "border-rule bg-paper"
              )}
            >
              <p
                className={cn(
                  "font-serif text-[1.18rem] leading-snug italic sm:text-[1.28rem]",
                  dusk ? "text-[#f2f0ea]" : "text-ink"
                )}
              >
                &ldquo;{podiumIssuer.milestoneTitle}&rdquo;
              </p>
              <p
                className={cn(
                  "mt-1 font-mono text-[10.5px]",
                  dusk ? "text-[#85858f]" : "text-ink-3"
                )}
              >
                Verification Oracle: {podiumIssuer.verificationSource} ·{" "}
                {podiumIssuer.closesIn} window
              </p>
            </div>

            {/* Dual YES / NO Probability Stage Chart */}
            <div className="mt-5">
              <PodiumStageChart
                points={podiumIssuer.sparkline}
                openCents={podiumIssuer.openYesCents}
                dusk={dusk}
              />
            </div>

            {/* Two-Sided Conviction Depth Tug-of-War Bar */}
            <div className="mt-4">
              <div className="flex items-center justify-between font-mono text-[10.5px] tabular-nums">
                <span className={dusk ? "text-[#5ec293]" : "text-ok"}>
                  YES BACKERS · {yesCents}% (${(yesVol / 1000).toFixed(1)}K)
                </span>
                <span className={dusk ? "text-[#e47654]" : "text-signal"}>
                  NO FADERS · {noCents}% (${(noVol / 1000).toFixed(1)}K)
                </span>
              </div>
              <div
                className={cn(
                  "mt-1.5 flex h-2 w-full overflow-hidden rounded-full",
                  dusk ? "bg-[#1d1d24]" : "bg-paper-sunken"
                )}
              >
                <div
                  className="h-full transition-[width] duration-300"
                  style={{
                    width: `${yesCents}%`,
                    backgroundColor: dusk ? "#5ec293" : "#246346",
                  }}
                />
                <div
                  className="h-full flex-1 transition-[width] duration-300"
                  style={{
                    backgroundColor: dusk
                      ? "rgba(228,118,84,0.45)"
                      : "rgba(179,58,25,0.32)",
                  }}
                />
              </div>
            </div>
          </div>

          {/* SINGLE Sculptural Podium QR Pass (Replaces 6x Barcode Clutter!) */}
          <div
            className={cn(
              "mt-6 flex flex-col justify-between gap-4 rounded-lg border p-4 sm:flex-row sm:items-center",
              dusk
                ? "border-[#282830] bg-[#141419]"
                : "border-rule-strong bg-paper"
            )}
          >
            <div className="flex items-center gap-4">
              <div
                className={cn(
                  "shrink-0 rounded-md p-1.5",
                  dusk
                    ? "bg-[#f4f1ea]"
                    : "border border-rule bg-white"
                )}
              >
                <BoothQrCode
                  value={podiumQrUrl}
                  size={74}
                  lightColor={dusk ? "#F4F1EA" : "#FFFFFF"}
                  darkColor="#141311"
                />
              </div>
              <div className="min-w-0">
                <p
                  className={cn(
                    "font-mono text-[10px] font-semibold tracking-[0.08em] uppercase",
                    dusk ? "text-[#5ec293]" : "text-ok"
                  )}
                >
                  Sidewalk Camera Scan · $1,000 Free Grant
                </p>
                <p
                  className={cn(
                    "mt-0.5 text-[14px] font-medium",
                    dusk ? "text-[#f2f0ea]" : "text-ink"
                  )}
                >
                  Back {podiumIssuer.name} ({podiumIssuer.ticker}) @ {yesCents}¢
                  or take No @ {noCents}¢
                </p>
                <p
                  className={cn(
                    "mt-0.5 text-xs",
                    dusk ? "text-[#8d8d96]" : "text-ink-3"
                  )}
                >
                  Trajectory Unit ${podiumIssuer.spotPrice.toFixed(2)} ·{" "}
                  {podiumIssuer.backersCount} active backers · Cap ≤
                  {podiumIssuer.incomeCapPct}%
                </p>
              </div>
            </div>

            <Link
              href={`/booth/scan/${podiumIssuer.slug}`}
              target="_blank"
              className={cn(
                "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md border px-3 font-mono text-[11px] font-medium transition-colors",
                dusk
                  ? "border-[#32323c] bg-[#1c1c23] text-[#f2f0ea] hover:bg-[#26262f]"
                  : "border-rule-strong bg-paper-raised text-ink hover:bg-paper-sunken"
              )}
            >
              Mobile Ticket
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </div>

        {/* RIGHT 5 COLUMNS: Arrival-Board Quote Ladder + Fixed-Height Sidewalk Feed */}
        <div className="flex flex-col justify-between lg:col-span-5">
          {/* All Listed Desks Quote Ladder */}
          <div>
            <div
              className={cn(
                "flex h-10 items-center justify-between border-b px-5 font-mono text-[10px] tracking-[0.08em] uppercase",
                dusk
                  ? "border-[#232328] bg-[#111115] text-[#8d8d96]"
                  : "border-rule bg-paper text-ink-3"
              )}
            >
              <span>Floor 01 Quote Ladder ({visibleIssuers.length} Desks)</span>
              <span>Yes · Intraday</span>
            </div>

            <ul
              className={cn(
                "divide-y",
                dusk ? "divide-[#202026]" : "divide-rule"
              )}
            >
              {visibleIssuers.map((issuer, idx) => {
                const active = issuer.slug === podiumIssuer.slug
                const flash = flashMap[issuer.slug]
                const d = issuer.yesCents - issuer.openYesCents

                return (
                  <li key={issuer.slug}>
                    <button
                      type="button"
                      onClick={() => onSelectIssuer(issuer.slug)}
                      className={cn(
                        "relative flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors duration-300 cursor-pointer",
                        active
                          ? dusk
                            ? "bg-[#17171e]"
                            : "bg-paper-sunken/85"
                          : dusk
                            ? "hover:bg-[#131318]"
                            : "hover:bg-paper/70",
                        flash === "up" &&
                          (dusk ? "bg-[#5ec293]/14" : "bg-ok/12"),
                        flash === "down" &&
                          (dusk ? "bg-[#e47654]/14" : "bg-signal-soft")
                      )}
                    >
                      {/* Active left rail accent */}
                      {active ? (
                        <span
                          aria-hidden
                          className={cn(
                            "absolute inset-y-0 left-0 w-[3px]",
                            dusk ? "bg-[#5ec293]" : "bg-ink"
                          )}
                        />
                      ) : null}

                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={cn(
                            "w-4 shrink-0 font-mono text-[10.5px] tabular-nums",
                            dusk ? "text-[#6e6e77]" : "text-ink-3"
                          )}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "font-serif text-[1.08rem] leading-tight",
                                dusk ? "text-[#f2f0ea]" : "text-ink",
                                active && "font-medium"
                              )}
                            >
                              {issuer.name}
                            </span>
                            <span
                              className={cn(
                                "font-mono text-[11px]",
                                dusk ? "text-[#8d8d96]" : "text-ink-3"
                              )}
                            >
                              {issuer.ticker}
                            </span>
                          </div>
                          <p
                            className={cn(
                              "mt-0.5 truncate text-xs",
                              dusk ? "text-[#85858f]" : "text-ink-3"
                            )}
                          >
                            {issuer.milestoneTitle}
                          </p>
                        </div>
                      </div>

                      {/* Right Tabular Quote + Mini Conviction Bar */}
                      <div className="flex shrink-0 items-center gap-3 tabular-nums">
                        <div className="hidden w-14 sm:block">
                          <div
                            className={cn(
                              "h-1.5 w-full overflow-hidden rounded-full",
                              dusk ? "bg-[#22222a]" : "bg-paper-sunken"
                            )}
                          >
                            <div
                              className="h-full rounded-full transition-[width] duration-300"
                              style={{
                                width: `${issuer.yesCents}%`,
                                backgroundColor: dusk ? "#5ec293" : "#246346",
                              }}
                            />
                          </div>
                          <p
                            className={cn(
                              "mt-1 text-right font-mono text-[9.5px]",
                              dusk ? "text-[#787882]" : "text-ink-3"
                            )}
                          >
                            ${issuer.spotPrice.toFixed(0)} traj
                          </p>
                        </div>

                        <div className="w-16 text-right font-mono">
                          <p
                            className={cn(
                              "text-base leading-none font-semibold",
                              dusk ? "text-[#f7f5f0]" : "text-ink"
                            )}
                          >
                            {issuer.yesCents}¢
                          </p>
                          <p
                            className={cn(
                              "mt-1 text-[10.5px] font-medium",
                              d >= 0
                                ? dusk
                                  ? "text-[#5ec293]"
                                  : "text-ok"
                                : dusk
                                  ? "text-[#e47654]"
                                  : "text-signal"
                            )}
                          >
                            {d >= 0 ? `+${d}¢` : `${d}¢`}
                          </p>
                        </div>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>

          {/* Bottom Fixed-Height Live Sidewalk Scans Ledger */}
          <div
            className={cn(
              "border-t",
              dusk ? "border-[#232328] bg-[#0b0b0e]" : "border-rule bg-paper"
            )}
          >
            <div
              className={cn(
                "flex h-9 items-center justify-between border-b px-5 font-mono text-[10px] tracking-[0.08em] uppercase",
                dusk
                  ? "border-[#202026] text-[#8d8d96]"
                  : "border-rule text-ink-3"
              )}
            >
              <span>Recent Sidewalk QR Fills</span>
              <span>{state.metrics.totalTrades} Cleared</span>
            </div>

            <ul
              className={cn(
                "divide-y font-mono text-[11px] tabular-nums",
                dusk ? "divide-[#1b1b20]" : "divide-rule"
              )}
            >
              {state.recentTrades.slice(0, 4).map((fill) => (
                <li
                  key={fill.id}
                  className="flex h-9 items-center justify-between gap-2 px-5"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={cn(
                        "font-semibold",
                        fill.side === "NO"
                          ? dusk
                            ? "text-[#e47654]"
                            : "text-signal"
                          : dusk
                            ? "text-[#5ec293]"
                            : "text-ok"
                      )}
                    >
                      {fill.side}
                    </span>
                    <span className={dusk ? "text-[#f2f0ea]" : "text-ink"}>
                      {fill.ticker}
                    </span>
                    <span
                      className={cn(
                        "truncate",
                        dusk ? "text-[#85858f]" : "text-ink-3"
                      )}
                    >
                      {fill.traderHandle}
                    </span>
                  </div>
                  <div className="shrink-0">
                    <span className={dusk ? "text-[#f2f0ea]" : "text-ink"}>
                      {fill.priceDisplay}
                    </span>{" "}
                    <span className={dusk ? "text-[#6e6e77]" : "text-ink-3"}>
                      · ${fill.stakeCredits}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* 4. Architectural Safe-Harbor Footnote */}
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-2 border-t px-5 py-2.5 font-mono text-[10px] sm:px-6",
          dusk
            ? "border-[#232328] bg-[#111115] text-[#7c7c84]"
            : "border-rule bg-paper text-ink-3"
        )}
      >
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck
            className={cn("size-3.5", dusk ? "text-[#5ec293]" : "text-ok")}
          />
          NON-SECURITIES EXHIBITION · 100% FREE PLAY-CREDITS · SIGNED VOLUNTEER WAIVERS ON FILE
        </span>
        <span>CLICK ANY LADDER ROW TO SPOTLIGHT PODIUM QR</span>
      </div>
    </section>
  )
}
