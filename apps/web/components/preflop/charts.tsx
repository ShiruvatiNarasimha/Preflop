"use client"

import * as React from "react"
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  LineSeries,
  LineStyle,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts"
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@workspace/ui/components/chart"
import type {
  ConvictionSignal,
  TvCandleDatum,
  TvLineDatum,
} from "./market-catalog"

export interface CrosshairReadout {
  timeLabel: string
  value?: number
  ohlc?: { open: number; high: number; low: number; close: number }
}

function formatUnixTime(t: Time): string {
  if (typeof t === "number") {
    const d = new Date(t * 1000)
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "UTC",
    })
  }
  return String(t)
}

function toShortRadarLabel(name: string): string {
  const cleaned = name
    .replace(/\band\b/gi, "")
    .replace(/&/g, "")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  const words = cleaned.split(" ").filter(Boolean)
  if (words.length <= 1) return cleaned.slice(0, 12)
  const two = `${words[0]} ${words[1]}`
  if (two.length <= 13) return two
  return words[0]!.slice(0, 12)
}

function useIsDarkTheme(): boolean {
  const [dark, setDark] = React.useState(false)
  React.useEffect(() => {
    const root = document.documentElement
    const update = () => setDark(root.classList.contains("dark"))
    update()
    const obs = new MutationObserver(update)
    obs.observe(root, { attributes: true, attributeFilter: ["class"] })
    return () => obs.disconnect()
  }, [])
  return dark
}

interface CompareSeriesItem {
  id: string
  title: string
  color: string
  isActive: boolean
  data: TvLineDatum[]
}

/**
 * TradingView Lightweight Charts v5 Canvas for Milestone Markets
 * Zero-teardown updates: chart instance is created once per (mode, theme) and updated in-place.
 */
export const MilestoneTradingChart = React.memo(function MilestoneTradingChart({
  mode,
  activeSeries,
  candles,
  compareSeries,
  onCrosshairMove,
}: {
  mode: "compare" | "price" | "candles"
  activeSeries: TvLineDatum[]
  candles: TvCandleDatum[]
  compareSeries: CompareSeriesItem[]
  onCrosshairMove?: (readout: CrosshairReadout | null) => void
}) {
  const dark = useIsDarkTheme()
  const containerRef = React.useRef<HTMLDivElement>(null)
  const chartRef = React.useRef<IChartApi | null>(null)
  const areaRef = React.useRef<ISeriesApi<"Area"> | null>(null)
  const candleRef = React.useRef<ISeriesApi<"Candlestick"> | null>(null)
  const compareRefs = React.useRef<Map<string, ISeriesApi<"Line">>>(new Map())
  const onMoveRef = React.useRef(onCrosshairMove)
  onMoveRef.current = onCrosshairMove

  // Create chart once per mode + theme
  React.useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const bg = dark ? "#1e1d19" : "#ffffff"
    const text = dark ? "#948e81" : "#67625a"
    const grid = dark ? "rgba(239, 235, 226, 0.06)" : "rgba(21, 20, 18, 0.06)"
    const border = dark ? "#302d27" : "#e6e3dc"
    const signal = dark ? "#e8704a" : "#b33a19"
    const ok = dark ? "#6fb592" : "#2f6b4f"
    const ink = dark ? "#efebe2" : "#151412"

    const chart: IChartApi = createChart(container, {
      width: container.clientWidth || 640,
      height: 310,
      layout: {
        background: { type: ColorType.Solid, color: bg },
        textColor: text,
        fontFamily:
          'var(--font-plex-mono), ui-monospace, SFMono-Regular, monospace',
        fontSize: 11,
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: grid, style: LineStyle.Dotted },
        horzLines: { color: grid, style: LineStyle.Dashed },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: dark ? "rgba(232, 112, 74, 0.45)" : "rgba(179, 58, 25, 0.4)",
          width: 1,
          style: LineStyle.Dashed,
          labelBackgroundColor: ink,
        },
        horzLine: {
          color: dark ? "rgba(232, 112, 74, 0.35)" : "rgba(179, 58, 25, 0.3)",
          width: 1,
          style: LineStyle.Dashed,
          labelBackgroundColor: signal,
        },
      },
      rightPriceScale: {
        borderColor: border,
        scaleMargins: { top: 0.16, bottom: 0.14 },
      },
      timeScale: {
        borderColor: border,
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 3,
      },
      handleScroll: { mouseWheel: true, pressedMouseMove: true },
      handleScale: { mouseWheel: true, pinch: true },
    })

    chartRef.current = chart
    areaRef.current = null
    candleRef.current = null
    compareRefs.current.clear()

    if (mode === "price") {
      const area = chart.addSeries(AreaSeries, {
        lineColor: signal,
        lineWidth: 2,
        topColor: dark ? "rgba(232, 112, 74, 0.24)" : "rgba(179, 58, 25, 0.18)",
        bottomColor: "rgba(179, 58, 25, 0.0)",
        crosshairMarkerRadius: 4,
        crosshairMarkerBorderColor: bg,
        crosshairMarkerBorderWidth: 2,
        crosshairMarkerBackgroundColor: signal,
        priceFormat: {
          type: "custom",
          minMove: 0.5,
          formatter: (price: number) => `${Math.round(price)}¢`,
        },
      })
      areaRef.current = area

      chart.subscribeCrosshairMove((param) => {
        if (!param.time || !param.point) {
          onMoveRef.current?.(null)
          return
        }
        const datum = param.seriesData.get(area) as
          | { value?: number }
          | undefined
        if (datum && typeof datum.value === "number") {
          onMoveRef.current?.({
            timeLabel: formatUnixTime(param.time),
            value: Math.round(datum.value),
          })
        }
      })
    } else if (mode === "candles") {
      const candle = chart.addSeries(CandlestickSeries, {
        upColor: ok,
        downColor: signal,
        borderUpColor: ok,
        borderDownColor: signal,
        wickUpColor: ok,
        wickDownColor: signal,
        priceFormat: {
          type: "custom",
          minMove: 0.5,
          formatter: (price: number) => `${Math.round(price)}¢`,
        },
      })
      candleRef.current = candle

      chart.subscribeCrosshairMove((param) => {
        if (!param.time || !param.point) {
          onMoveRef.current?.(null)
          return
        }
        const datum = param.seriesData.get(candle) as
          | { open?: number; high?: number; low?: number; close?: number }
          | undefined
        if (
          datum &&
          typeof datum.open === "number" &&
          typeof datum.high === "number" &&
          typeof datum.low === "number" &&
          typeof datum.close === "number"
        ) {
          onMoveRef.current?.({
            timeLabel: formatUnixTime(param.time),
            value: Math.round(datum.close),
            ohlc: {
              open: Math.round(datum.open),
              high: Math.round(datum.high),
              low: Math.round(datum.low),
              close: Math.round(datum.close),
            },
          })
        }
      })
    } else {
      let activeLine: ISeriesApi<"Line"> | null = null
      for (const s of compareSeries) {
        const line = chart.addSeries(LineSeries, {
          color: s.isActive ? signal : s.color,
          lineWidth: s.isActive ? 2 : 1,
          priceLineVisible: s.isActive,
          lastValueVisible: s.isActive,
          crosshairMarkerVisible: s.isActive,
          priceFormat: {
            type: "custom",
            minMove: 0.5,
            formatter: (price: number) => `${Math.round(price)}¢`,
          },
        })
        compareRefs.current.set(s.id, line)
        if (s.isActive) activeLine = line
      }

      chart.subscribeCrosshairMove((param) => {
        if (!param.time || !param.point || !activeLine) {
          onMoveRef.current?.(null)
          return
        }
        const datum = param.seriesData.get(activeLine) as
          | { value?: number }
          | undefined
        if (datum && typeof datum.value === "number") {
          onMoveRef.current?.({
            timeLabel: formatUnixTime(param.time),
            value: Math.round(datum.value),
          })
        }
      })
    }

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.floor(entry.contentRect.width)
        if (w > 0) chart.applyOptions({ width: w })
      }
    })
    ro.observe(container)

    return () => {
      ro.disconnect()
      chart.remove()
      chartRef.current = null
      areaRef.current = null
      candleRef.current = null
      compareRefs.current.clear()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, dark])

  // Fast in-place data updates without recreating chart canvas
  React.useEffect(() => {
    const chart = chartRef.current
    if (!chart) return

    if (mode === "price" && areaRef.current) {
      areaRef.current.setData(
        activeSeries.map((pt) => ({
          time: pt.time as UTCTimestamp,
          value: pt.value,
        }))
      )
      chart.timeScale().fitContent()
    } else if (mode === "candles" && candleRef.current) {
      candleRef.current.setData(
        candles.map((c) => ({
          time: c.time as UTCTimestamp,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        }))
      )
      chart.timeScale().fitContent()
    } else if (mode === "compare") {
      for (const s of compareSeries) {
        const line = compareRefs.current.get(s.id)
        if (line) {
          line.setData(
            s.data.map((pt) => ({
              time: pt.time as UTCTimestamp,
              value: pt.value,
            }))
          )
        }
      }
      chart.timeScale().fitContent()
    }
  }, [mode, dark, activeSeries, candles, compareSeries])

  return <div ref={containerRef} className="h-[310px] w-full" />
})

/**
 * TradingView Lightweight Charts v5 Canvas for Perpetual Trajectory Units
 */
export const TrajectoryTradingChart = React.memo(
  function TrajectoryTradingChart({
    series,
    onCrosshairMove,
  }: {
    series: TvLineDatum[]
    onCrosshairMove?: (readout: CrosshairReadout | null) => void
  }) {
    const dark = useIsDarkTheme()
    const containerRef = React.useRef<HTMLDivElement>(null)
    const chartRef = React.useRef<IChartApi | null>(null)
    const areaRef = React.useRef<ISeriesApi<"Area"> | null>(null)
    const onMoveRef = React.useRef(onCrosshairMove)
    onMoveRef.current = onCrosshairMove

    React.useEffect(() => {
      const container = containerRef.current
      if (!container) return

      const bg = dark ? "#1e1d19" : "#ffffff"
      const text = dark ? "#948e81" : "#67625a"
      const grid = dark
        ? "rgba(239, 235, 226, 0.06)"
        : "rgba(21, 20, 18, 0.06)"
      const border = dark ? "#302d27" : "#e6e3dc"
      const viz1 = dark ? "#5b8fd4" : "#3a72b8"
      const ink = dark ? "#efebe2" : "#151412"

      const chart: IChartApi = createChart(container, {
        width: container.clientWidth || 640,
        height: 310,
        layout: {
          background: { type: ColorType.Solid, color: bg },
          textColor: text,
          fontFamily:
            'var(--font-plex-mono), ui-monospace, SFMono-Regular, monospace',
          fontSize: 11,
          attributionLogo: false,
        },
        grid: {
          vertLines: { color: grid, style: LineStyle.Dotted },
          horzLines: { color: grid, style: LineStyle.Dashed },
        },
        crosshair: {
          mode: CrosshairMode.Normal,
          vertLine: {
            color: dark ? "rgba(91, 143, 212, 0.45)" : "rgba(58, 114, 184, 0.4)",
            width: 1,
            style: LineStyle.Dashed,
            labelBackgroundColor: ink,
          },
          horzLine: {
            color: dark ? "rgba(91, 143, 212, 0.35)" : "rgba(58, 114, 184, 0.3)",
            width: 1,
            style: LineStyle.Dashed,
            labelBackgroundColor: viz1,
          },
        },
        rightPriceScale: {
          borderColor: border,
          scaleMargins: { top: 0.16, bottom: 0.14 },
        },
        timeScale: {
          borderColor: border,
          timeVisible: true,
          secondsVisible: false,
          rightOffset: 3,
        },
        handleScroll: { mouseWheel: true, pressedMouseMove: true },
        handleScale: { mouseWheel: true, pinch: true },
      })

      const area = chart.addSeries(AreaSeries, {
        lineColor: viz1,
        lineWidth: 2,
        topColor: dark
          ? "rgba(91, 143, 212, 0.24)"
          : "rgba(58, 114, 184, 0.18)",
        bottomColor: "rgba(58, 114, 184, 0.0)",
        crosshairMarkerRadius: 4,
        crosshairMarkerBorderColor: bg,
        crosshairMarkerBorderWidth: 2,
        crosshairMarkerBackgroundColor: viz1,
        priceFormat: {
          type: "custom",
          minMove: 0.01,
          formatter: (price: number) => `$${price.toFixed(2)}`,
        },
      })

      chartRef.current = chart
      areaRef.current = area

      chart.subscribeCrosshairMove((param) => {
        if (!param.time || !param.point) {
          onMoveRef.current?.(null)
          return
        }
        const datum = param.seriesData.get(area) as
          | { value?: number }
          | undefined
        if (datum && typeof datum.value === "number") {
          onMoveRef.current?.({
            timeLabel: formatUnixTime(param.time),
            value: Number(datum.value.toFixed(2)),
          })
        }
      })

      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const w = Math.floor(entry.contentRect.width)
          if (w > 0) chart.applyOptions({ width: w })
        }
      })
      ro.observe(container)

      return () => {
        ro.disconnect()
        chart.remove()
        chartRef.current = null
        areaRef.current = null
      }
    }, [dark])

    React.useEffect(() => {
      const chart = chartRef.current
      const area = areaRef.current
      if (!chart || !area) return
      area.setData(
        series.map((pt) => ({
          time: pt.time as UTCTimestamp,
          value: pt.value,
        }))
      )
      chart.timeScale().fitContent()
    }, [dark, series])

    return <div ref={containerRef} className="h-[310px] w-full" />
  }
)

/**
 * Pure Zero-Overhead SVG Mini Sparkline (replaces Recharts AreaChart in loops — 100x faster)
 */
export const MiniSparklineChart = React.memo(function MiniSparklineChart({
  data,
  positive = true,
}: {
  data: { i: number; v: number }[]
  positive?: boolean
}) {
  const w = 78
  const h = 28
  const padY = 3

  const { linePoints, areaPoints } = React.useMemo(() => {
    if (data.length === 0) return { linePoints: "", areaPoints: "" }
    let min = Infinity
    let max = -Infinity
    for (const d of data) {
      if (d.v < min) min = d.v
      if (d.v > max) max = d.v
    }
    const span = Math.max(0.5, max - min)
    const stepX = data.length > 1 ? w / (data.length - 1) : w

    const coords = data.map((d, idx) => {
      const x = Number((idx * stepX).toFixed(1))
      const y = Number(
        (h - padY - ((d.v - min) / span) * (h - padY * 2)).toFixed(1)
      )
      return `${x},${y}`
    })

    const line = coords.join(" ")
    const area = `0,${h} ${line} ${w},${h}`
    return { linePoints: line, areaPoints: area }
  }, [data])

  const stroke = positive ? "var(--ok)" : "var(--signal)"

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className="h-[28px] w-[78px] shrink-0 overflow-visible"
      aria-hidden
    >
      <polygon points={areaPoints} fill={stroke} fillOpacity={0.12} />
      <polyline
        points={linePoints}
        fill="none"
        stroke={stroke}
        strokeWidth={1.6}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
})

/**
 * Conviction Engine Radar Chart styled with Cityverse tokens
 */
const convictionChartConfig = {
  score: {
    label: "Conviction Signal",
    color: "var(--signal)",
  },
} satisfies ChartConfig

export const ConvictionRadarChart = React.memo(function ConvictionRadarChart({
  signals,
}: {
  signals: ConvictionSignal[]
}) {
  const data = React.useMemo(
    () =>
      signals.map((s) => ({
        subject: toShortRadarLabel(s.name),
        fullName: s.name,
        score: s.score,
      })),
    [signals]
  )

  return (
    <ChartContainer
      config={convictionChartConfig}
      initialDimension={{ width: 280, height: 240 }}
      className="mx-auto h-[240px] w-full max-w-[300px] aspect-auto"
    >
      <RadarChart
        data={data}
        cx="50%"
        cy="50%"
        outerRadius="56%"
        margin={{ top: 18, right: 34, bottom: 18, left: 34 }}
      >
        <PolarGrid stroke="var(--rule-strong)" />
        <PolarRadiusAxis
          angle={30}
          domain={[0, 100]}
          tick={false}
          axisLine={false}
        />
        <PolarAngleAxis
          dataKey="subject"
          tick={{ fill: "var(--ink-3)", fontSize: 10.5, fontWeight: 500 }}
        />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent indicator="line" />}
        />
        <Radar
          dataKey="score"
          stroke="var(--signal)"
          strokeWidth={2}
          fill="var(--signal)"
          fillOpacity={0.18}
          dot={{
            r: 3,
            fill: "var(--signal)",
            stroke: "var(--paper-raised)",
            strokeWidth: 1.5,
          }}
          isAnimationActive={false}
        />
      </RadarChart>
    </ChartContainer>
  )
})

/**
 * Portfolio Account Equity Area Chart styled with Cityverse tokens
 */
const equityChartConfig = {
  equity: {
    label: "Total Equity",
    color: "var(--signal)",
  },
} satisfies ChartConfig

export const PortfolioEquityChart = React.memo(function PortfolioEquityChart({
  data,
}: {
  data: { label: string; equity: number }[]
}) {
  const gradId = `equity-${React.useId().replace(/:/g, "")}`
  const vals = data.map((d) => d.equity)
  const minData = Math.min(...vals, 100000)
  const maxData = Math.max(...vals, 100000)
  const spread = Math.max(80, (maxData - minData) * 0.45)
  const minVal = Math.floor(minData - spread)
  const maxVal = Math.ceil(maxData + spread)

  return (
    <ChartContainer
      config={equityChartConfig}
      initialDimension={{ width: 560, height: 220 }}
      className="h-[220px] w-full aspect-auto"
    >
      <AreaChart
        data={data}
        margin={{ top: 12, right: 14, left: 6, bottom: 2 }}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--signal)" stopOpacity={0.22} />
            <stop offset="95%" stopColor="var(--signal)" stopOpacity={0.01} />
          </linearGradient>
        </defs>
        <CartesianGrid
          vertical={false}
          stroke="var(--rule)"
          strokeDasharray="3 3"
        />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tick={{ fontSize: 11, fill: "var(--ink-3)" }}
        />
        <YAxis
          domain={[minVal, maxVal]}
          tickLine={false}
          axisLine={false}
          width={64}
          tick={{ fontSize: 11, fill: "var(--ink-3)" }}
          tickFormatter={(v: number) => `$${(v / 1000).toFixed(2)}k`}
        />
        <ReferenceLine
          y={100000}
          stroke="var(--rule-strong)"
          strokeDasharray="4 4"
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              indicator="line"
              formatter={(value) => (
                <span className="font-mono font-medium text-ink tabular-nums">
                  $
                  {Number(value).toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              )}
            />
          }
        />
        <Area
          type="monotone"
          dataKey="equity"
          stroke="var(--signal)"
          strokeWidth={2}
          fill={`url(#${gradId})`}
          dot={{
            r: 3,
            fill: "var(--signal)",
            stroke: "var(--paper-raised)",
            strokeWidth: 1.5,
          }}
          activeDot={{
            r: 4.5,
            fill: "var(--signal)",
            stroke: "var(--paper-raised)",
            strokeWidth: 2,
          }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ChartContainer>
  )
})

/**
 * Portfolio Allocation Donut Chart styled with Cityverse tokens
 */
const allocationChartConfig = {
  cash: { label: "Cash Available", color: "var(--rule-strong)" },
  milestones: { label: "Milestone Contracts", color: "var(--signal)" },
  trajectory: { label: "Trajectory Units", color: "var(--viz-1)" },
} satisfies ChartConfig

export const PortfolioAllocationChart = React.memo(
  function PortfolioAllocationChart({
    cash,
    milestones,
    trajectory,
  }: {
    cash: number
    milestones: number
    trajectory: number
  }) {
    const data = [
      {
        key: "cash",
        name: "Cash Available",
        value: Math.max(0, cash),
        fill: "var(--rule-strong)",
      },
      {
        key: "milestones",
        name: "Milestones",
        value: Math.max(0, milestones),
        fill: "var(--signal)",
      },
      {
        key: "trajectory",
        name: "Trajectory Units",
        value: Math.max(0, trajectory),
        fill: "var(--viz-1)",
      },
    ].filter((d) => d.value > 0)

    return (
      <ChartContainer
        config={allocationChartConfig}
        initialDimension={{ width: 175, height: 175 }}
        className="mx-auto h-[175px] w-[175px] aspect-square"
      >
        <PieChart>
          <ChartTooltip
            content={
              <ChartTooltipContent
                hideLabel
                formatter={(value) => (
                  <span className="font-mono font-medium text-ink tabular-nums">
                    $
                    {Number(value).toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                )}
              />
            }
          />
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={52}
            outerRadius={74}
            paddingAngle={2}
            strokeWidth={0}
            isAnimationActive={false}
          >
            {data.map((entry) => (
              <Cell key={entry.key} fill={entry.fill} />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
    )
  }
)

/**
 * Multi-Year Covenant Cashflow & Payback Projection Chart styled with Cityverse tokens
 */
const covenantChartConfig = {
  projectedTeb: {
    label: "Projected Annual TEB",
    color: "var(--rule-strong)",
  },
  covenantShare: {
    label: "Annual Covenant Payout",
    color: "var(--signal)",
  },
} satisfies ChartConfig

export const CovenantProjectionChart = React.memo(
  function CovenantProjectionChart({
    raiseAmount,
    incomeSharePct,
    termYears,
  }: {
    raiseAmount: number
    incomeSharePct: number
    termYears: number
  }) {
    const gradId = `cov-${React.useId().replace(/:/g, "")}`
    const baseAnnual = Math.max(
      140_000,
      Math.round(
        (raiseAmount / Math.max(0.08, (incomeSharePct / 100) * termYears)) *
          0.72
      )
    )

    const data = React.useMemo(
      () =>
        Array.from({ length: termYears }, (_, i) => {
          const year = i + 1
          const growth = Math.pow(1.16, i)
          const teb = Math.round(baseAnnual * growth)
          const payout = Math.round(teb * (incomeSharePct / 100))
          return {
            year: `Yr ${year}`,
            projectedTeb: teb,
            covenantShare: payout,
          }
        }),
      [baseAnnual, incomeSharePct, termYears]
    )

    return (
      <ChartContainer
        config={covenantChartConfig}
        initialDimension={{ width: 460, height: 215 }}
        className="h-[215px] w-full aspect-auto"
      >
        <ComposedChart
          data={data}
          margin={{ top: 12, right: 6, left: 2, bottom: 0 }}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--signal)" stopOpacity={0.24} />
              <stop offset="95%" stopColor="var(--signal)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid
            vertical={false}
            stroke="var(--rule)"
            strokeDasharray="3 3"
          />
          <XAxis
            dataKey="year"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "var(--ink-3)" }}
          />
          <YAxis
            yAxisId="teb"
            tickLine={false}
            axisLine={false}
            width={48}
            tick={{ fontSize: 10.5, fill: "var(--ink-3)" }}
            tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`}
          />
          <YAxis
            yAxisId="payout"
            orientation="right"
            tickLine={false}
            axisLine={false}
            width={44}
            tick={{ fontSize: 10.5, fill: "var(--signal)" }}
            tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value, name) => (
                  <div className="flex w-full items-center justify-between gap-4">
                    <span className="text-ink-3">
                      {name === "projectedTeb"
                        ? "Est. TEB"
                        : "Annual Payout"}
                    </span>
                    <span className="font-mono font-medium text-ink tabular-nums">
                      ${Number(value).toLocaleString("en-US")}
                    </span>
                  </div>
                )}
              />
            }
          />
          <Bar
            yAxisId="teb"
            dataKey="projectedTeb"
            fill="var(--rule-strong)"
            radius={[4, 4, 0, 0]}
            maxBarSize={26}
            isAnimationActive={false}
          />
          <Area
            yAxisId="payout"
            type="monotone"
            dataKey="covenantShare"
            stroke="var(--signal)"
            strokeWidth={2}
            fill={`url(#${gradId})`}
            dot={{
              r: 3,
              fill: "var(--signal)",
              stroke: "var(--paper-raised)",
              strokeWidth: 1.5,
            }}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ChartContainer>
    )
  }
)
