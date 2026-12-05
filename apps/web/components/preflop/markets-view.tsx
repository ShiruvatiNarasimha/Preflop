"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowUpRight,
  Clock,
  FlaskConical,
  Layers,
  SearchIcon,
  Star,
  Wallet,
} from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { MiniSparklineChart } from "./charts"
import {
  PERSON_PROFILES,
  formatCompactVolume,
  formatCurrency,
  formatMultiplier,
  generateProbabilitySeries,
  type PersonCategory,
  type PersonProfile,
} from "./market-catalog"
import { Dot, PageHeader, Pill, StatCell } from "./primitives"
import { QuickTradeDrawer, type QuickTradeTarget } from "./quick-trade-drawer"
import {
  useLiveTape,
  useMilestonePrice,
  useMilestoneVolume,
  usePlatformVolume,
  usePortfolioValuation,
  usePreflop,
  useTrajectorySpot,
} from "./store"

type CategoryFilter = "All" | "Following" | PersonCategory
type SortKey = "volume" | "movers" | "closing"
type InspectorTab = "inspector" | "tape" | "closing"

const TOTAL_MARKETS = PERSON_PROFILES.reduce(
  (acc, p) => acc + p.milestones.length,
  0
)

/**
 * Isolated KPI Strip so only the strip updates on live platform volume or equity changes.
 */
function MarketsKpiStrip({
  openPositionsCount,
  followedCount,
}: {
  openPositionsCount: number
  followedCount: number
}) {
  const totalPlatformVolume = usePlatformVolume()
  const { totalEquity, netPnl, positionsValue } = usePortfolioValuation()

  return (
    <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-rule bg-rule sm:grid-cols-3 lg:grid-cols-6">
      <StatCell
        label="Simulated Volume"
        value={formatCompactVolume(totalPlatformVolume)}
        note="+14.2% 24h order flow"
        tone="ok"
      />
      <StatCell
        label="Active Contracts"
        value={`${TOTAL_MARKETS}`}
        note={`Across ${PERSON_PROFILES.length} listed people`}
      />
      <StatCell
        label="Desk Equity"
        value={formatCurrency(totalEquity, 0)}
        note={`MTM ${formatCurrency(positionsValue, 0)} deployed`}
      />
      <StatCell
        label="Net Session P&L"
        value={`${netPnl >= 0 ? "+" : ""}${formatCurrency(netPnl)}`}
        note="Realized + unrealized"
        tone={netPnl > 0 ? "ok" : netPnl < 0 ? "signal" : "default"}
      />
      <StatCell
        label="Open Positions"
        value={openPositionsCount}
        note={`${followedCount} people on watchlist`}
      />
      <StatCell
        label="Settlement Mode"
        value="Binary $1"
        note="1¢ clearing · ≤25% cap"
      />
    </div>
  )
}

/**
 * Memoized Market Row: subscribes ONLY to its own lead milestone + trajectory spot.
 */
const MarketPersonRow = React.memo(function MarketPersonRow({
  person,
  isSelected,
  isWatched,
  onSelect,
  onToggleWatch,
  onQuickTrade,
}: {
  person: PersonProfile
  isSelected: boolean
  isWatched: boolean
  onSelect: (slug: string) => void
  onToggleWatch: (slug: string) => void
  onQuickTrade: (target: QuickTradeTarget) => void
}) {
  const lead = person.milestones[0]!
  const yesCents = useMilestonePrice(lead.id, lead.baseYesCents)
  const noCents = 100 - yesCents
  const leadVol = useMilestoneVolume(lead.id, lead.baseVolume)
  const trajSpot = useTrajectorySpot(person.slug, person.trajectory.spotPrice)

  const sparkData = React.useMemo(
    () =>
      generateProbabilitySeries(lead.id, yesCents, lead.delta24h, "1M").map(
        (v, i) => ({ i, v })
      ),
    [lead.id, yesCents, lead.delta24h]
  )

  return (
    <tr
      onClick={() => onSelect(person.slug)}
      className={cn(
        "cursor-pointer transition-colors",
        isSelected ? "bg-paper-sunken/85" : "hover:bg-paper/75"
      )}
    >
      {/* Person + Ticker */}
      <td className="py-3 pr-3 pl-4 align-middle sm:pl-6">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onToggleWatch(person.slug)
            }}
            aria-label={isWatched ? "Remove from watchlist" : "Add to watchlist"}
            className="inline-flex size-6 shrink-0 items-center justify-center rounded text-ink-3 hover:bg-paper-sunken hover:text-ink cursor-pointer"
          >
            <Star
              className={cn(
                "size-3.5",
                isWatched ? "fill-signal text-signal" : "text-ink-3"
              )}
              strokeWidth={1.75}
            />
          </button>
          <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-rule bg-paper font-mono text-[11px] font-medium text-ink">
            {person.initials}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Link
                href={`/person/${person.slug}`}
                onClick={(e) => e.stopPropagation()}
                className="truncate font-medium text-ink hover:text-signal transition-colors"
              >
                {person.name}
              </Link>
              <Pill tone="muted">{person.category}</Pill>
            </div>
            <p className="truncate font-mono text-[11px] text-ink-3">
              {person.company} · {person.trajectory.ticker}{" "}
              <span className="text-ink-2">{formatCurrency(trajSpot)}</span>
            </p>
          </div>
        </div>
      </td>

      {/* Lead Milestone */}
      <td className="hidden px-3 py-3 align-middle md:table-cell">
        <p className="max-w-[260px] truncate text-[13px] text-ink">
          {lead.title}
        </p>
        <p className="mt-0.5 font-mono text-[10px] text-ink-3 tabular-nums">
          Closes {lead.closes} · {formatCompactVolume(leadVol)} vol
        </p>
      </td>

      {/* Pure SVG Sparkline */}
      <td className="hidden px-3 py-3 align-middle lg:table-cell">
        <div className="flex items-center gap-2">
          <MiniSparklineChart data={sparkData} positive={lead.delta24h >= 0} />
          <span
            className={cn(
              "font-mono text-[11px] tabular-nums",
              lead.delta24h >= 0 ? "text-ok" : "text-signal"
            )}
          >
            {lead.delta24h >= 0 ? "+" : ""}
            {lead.delta24h}¢
          </span>
        </div>
      </td>

      {/* Quick Yes / No Action Buttons */}
      <td className="px-3 py-3 align-middle">
        <div className="flex items-center gap-1.5 tabular-nums">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onQuickTrade({ person, milestone: lead, side: "Yes" })
            }}
            className="inline-flex h-7 items-center gap-1 rounded border border-ok/35 bg-ok/10 px-2 font-mono text-[11px] font-medium text-ok transition-colors hover:bg-ok hover:text-paper cursor-pointer"
          >
            <span>Yes</span>
            <span>{yesCents}¢</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onQuickTrade({ person, milestone: lead, side: "No" })
            }}
            className="inline-flex h-7 items-center gap-1 rounded border border-signal/30 bg-signal-soft px-2 font-mono text-[11px] font-medium text-signal transition-colors hover:bg-signal hover:text-paper cursor-pointer"
          >
            <span>No</span>
            <span>{noCents}¢</span>
          </button>
        </div>
      </td>

      {/* Terminal Link */}
      <td className="py-3 pr-4 pl-2 text-right align-middle sm:pr-6">
        <Link
          href={`/person/${person.slug}`}
          onClick={(e) => e.stopPropagation()}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-rule bg-paper px-2 font-mono text-[11px] text-ink-2 transition-colors hover:border-rule-strong hover:text-ink"
        >
          <span>Trade</span>
          <ArrowUpRight className="size-3" />
        </Link>
      </td>
    </tr>
  )
})

const InspectorMilestoneItem = React.memo(function InspectorMilestoneItem({
  person,
  milestone,
  onQuickTrade,
}: {
  person: PersonProfile
  milestone: PersonProfile["milestones"][number]
  onQuickTrade: (target: QuickTradeTarget) => void
}) {
  const yesCents = useMilestonePrice(milestone.id, milestone.baseYesCents)
  const noCents = 100 - yesCents
  const vol = useMilestoneVolume(milestone.id, milestone.baseVolume)

  return (
    <div className="rounded-md border border-rule bg-paper p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-ink leading-snug">
            {milestone.title}
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-ink-3 tabular-nums">
            {milestone.closes} · {formatCompactVolume(vol)} vol ·{" "}
            {formatMultiplier(yesCents)} Yes
          </p>
        </div>
        <span
          className={cn(
            "shrink-0 font-mono text-xs font-semibold tabular-nums",
            milestone.delta24h >= 0 ? "text-ok" : "text-signal"
          )}
        >
          {yesCents}¢
        </span>
      </div>
      <div className="mt-2.5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onQuickTrade({ person, milestone, side: "Yes" })}
          className="flex-1 h-7 rounded border border-ok/35 bg-ok/10 font-mono text-[11px] font-medium text-ok transition-colors hover:bg-ok hover:text-paper cursor-pointer tabular-nums"
        >
          Buy Yes {yesCents}¢
        </button>
        <button
          type="button"
          onClick={() => onQuickTrade({ person, milestone, side: "No" })}
          className="flex-1 h-7 rounded border border-signal/30 bg-signal-soft font-mono text-[11px] font-medium text-signal transition-colors hover:bg-signal hover:text-paper cursor-pointer tabular-nums"
        >
          Buy No {noCents}¢
        </button>
      </div>
    </div>
  )
})

function LiveOrderTapePanel() {
  const liveTape = useLiveTape()
  return (
    <ul className="divide-y divide-rule">
      {liveTape.slice(0, 14).map((fill) => (
        <li key={fill.id} className="px-4 py-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <Link
              href={`/person/${fill.personSlug}`}
              className="truncate font-medium text-ink hover:text-signal transition-colors"
            >
              {fill.personName}
            </Link>
            <span className="shrink-0 font-mono text-[10px] text-ink-3">
              {fill.timestamp}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="truncate text-ink-2">{fill.instrument}</span>
            <span className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] tabular-nums">
              <Pill tone={fill.side === "Yes" ? "ok" : "signal"}>
                {fill.action} {fill.side}
              </Pill>
              <span className="font-medium text-ink">{fill.priceDisplay}</span>
              <span className="text-ink-3">×{fill.quantity}</span>
            </span>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function MarketsView() {
  const { user, toggleWatchlist, milestonePositions, trajectoryPositions } =
    usePreflop()

  const [category, setCategory] = React.useState<CategoryFilter>("All")
  const [sortBy, setSortBy] = React.useState<SortKey>("volume")
  const [search, setSearch] = React.useState("")
  const deferredSearch = React.useDeferredValue(search)
  const [selectedSlug, setSelectedSlug] = React.useState<string>(
    PERSON_PROFILES[0]!.slug
  )
  const [inspectorTab, setInspectorTab] =
    React.useState<InspectorTab>("inspector")
  const [quickTrade, setQuickTrade] = React.useState<QuickTradeTarget | null>(
    null
  )

  const filteredPeople = React.useMemo(() => {
    const q = deferredSearch.trim().toLowerCase()
    const list = PERSON_PROFILES.filter((p) => {
      if (category === "Following" && !user.watchlist.includes(p.slug)) {
        return false
      }
      if (
        category !== "All" &&
        category !== "Following" &&
        p.category !== category
      ) {
        return false
      }
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        p.company.toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q) ||
        p.trajectory.ticker.toLowerCase().includes(q) ||
        p.milestones.some(
          (m) =>
            m.title.toLowerCase().includes(q) ||
            m.question.toLowerCase().includes(q)
        )
      )
    })

    return [...list].sort((a, b) => {
      if (sortBy === "volume") {
        const volA = a.milestones.reduce((acc, m) => acc + m.baseVolume, 0)
        const volB = b.milestones.reduce((acc, m) => acc + m.baseVolume, 0)
        return volB - volA
      }
      if (sortBy === "movers") {
        const moveA = Math.max(...a.milestones.map((m) => Math.abs(m.delta24h)))
        const moveB = Math.max(...b.milestones.map((m) => Math.abs(m.delta24h)))
        return moveB - moveA
      }
      const closeA = Math.min(
        ...a.milestones.map((m) => Date.parse(m.closesIso))
      )
      const closeB = Math.min(
        ...b.milestones.map((m) => Date.parse(m.closesIso))
      )
      return closeA - closeB
    })
  }, [category, deferredSearch, sortBy, user.watchlist])

  const selectedPerson = React.useMemo(
    () =>
      PERSON_PROFILES.find((p) => p.slug === selectedSlug) ??
      PERSON_PROFILES[0]!,
    [selectedSlug]
  )

  const closingSoonList = React.useMemo(() => {
    return PERSON_PROFILES.flatMap((p) =>
      p.milestones.map((m) => ({ person: p, milestone: m }))
    )
      .sort(
        (a, b) =>
          Date.parse(a.milestone.closesIso) - Date.parse(b.milestone.closesIso)
      )
      .slice(0, 8)
  }, [])

  const openPositionsCount =
    milestonePositions.length + trajectoryPositions.length

  const categories: { id: CategoryFilter; label: string }[] = [
    { id: "All", label: `All (${PERSON_PROFILES.length})` },
    { id: "Following", label: `Watchlist (${user.watchlist.length})` },
    { id: "Founder", label: "Founders" },
    { id: "Creator", label: "Creators" },
    { id: "Athlete", label: "Athletes" },
    { id: "Artist", label: "Artists" },
  ]

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Top Editorial Header + KPI Strip (Exact Cityverse ReviewWorkspace Spec) */}
      <div className="border-b border-rule px-4 pt-6 pb-5 sm:px-6 lg:px-8">
        <PageHeader
          eyebrow="Human Capital Exchange · Simulated $100K Desk"
          title="Live Markets Matrix"
          description="Trade verified binary milestone contracts and perpetual Trajectory Units on founders, creators, athletes, and artists."
          actions={
            <>
              <Link
                href="/genesis"
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-signal/40 bg-signal-soft px-3 text-[13px] font-medium text-signal transition-colors hover:bg-signal hover:text-paper"
              >
                <FlaskConical className="size-3.5" strokeWidth={1.75} />
                Create Market → Genesis
              </Link>
              <Link
                href="/raise"
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-rule-strong bg-paper-raised px-3 text-[13px] text-ink-2 transition-colors hover:border-ink-3 hover:text-ink"
              >
                <Layers className="size-3.5 text-signal" strokeWidth={1.75} />
                Model a Raise
              </Link>
              <Link
                href="/portfolio"
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-ink px-3.5 text-[13px] font-medium text-paper transition-opacity hover:opacity-90"
              >
                <Wallet className="size-3.5" strokeWidth={1.75} />
                Portfolio
              </Link>
            </>
          }
        />

        <MarketsKpiStrip
          openPositionsCount={openPositionsCount}
          followedCount={user.watchlist.length}
        />
      </div>

      {/* Main Split Workspace: Left Auditable Markets Matrix + Right Live Inspector */}
      <div className="grid min-h-0 flex-1 grid-cols-1 xl:grid-cols-[minmax(0,1fr)_420px]">
        {/* Left Column: Filter Toolbar + Dense Markets Matrix */}
        <div className="flex min-w-0 flex-col border-r border-rule">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule bg-paper-raised px-4 py-2.5 sm:px-6">
            <div className="flex flex-wrap items-center gap-1">
              {categories.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setCategory(chip.id)}
                  className={cn(
                    "h-7 rounded-md px-2.5 text-xs transition-colors cursor-pointer",
                    category === chip.id
                      ? "bg-ink font-medium text-paper"
                      : "text-ink-2 hover:bg-paper-sunken hover:text-ink"
                  )}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <div className="flex w-full items-center gap-2 sm:w-auto">
              <select
                aria-label="Sort markets"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="h-7 rounded-md border border-rule bg-paper px-2 font-mono text-[11px] text-ink outline-none focus:border-signal"
              >
                <option value="volume">Sort: Volume</option>
                <option value="movers">Sort: 24h Movers</option>
                <option value="closing">Sort: Closing Soon</option>
              </select>

              <div className="relative flex-1 sm:w-52">
                <SearchIcon className="pointer-events-none absolute top-1.5 left-2.5 size-3.5 text-ink-3" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter person, ticker…"
                  aria-label="Filter markets"
                  className="h-7 w-full rounded-md border border-rule bg-paper pr-2.5 pl-8 text-xs text-ink outline-none placeholder:text-ink-3 focus:border-signal"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-rule bg-paper font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                  <th className="py-2.5 pr-3 pl-4 sm:pl-6">Person / Ticker</th>
                  <th className="hidden px-3 py-2.5 md:table-cell">
                    Lead Milestone
                  </th>
                  <th className="hidden px-3 py-2.5 lg:table-cell">
                    30D Trend
                  </th>
                  <th className="px-3 py-2.5">Quick Trade</th>
                  <th className="py-2.5 pr-4 pl-2 text-right sm:pr-6">
                    Terminal
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule bg-paper-raised">
                {filteredPeople.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-12 text-center font-mono text-xs text-ink-3"
                    >
                      No markets match your current filter.
                    </td>
                  </tr>
                ) : (
                  filteredPeople.map((person) => (
                    <MarketPersonRow
                      key={person.slug}
                      person={person}
                      isSelected={selectedPerson.slug === person.slug}
                      isWatched={user.watchlist.includes(person.slug)}
                      onSelect={setSelectedSlug}
                      onToggleWatch={toggleWatchlist}
                      onQuickTrade={setQuickTrade}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Live Market Inspector & Order-Flow Tape (Exact Cityverse Split Pane) */}
        <aside className="flex min-w-0 flex-col bg-paper-raised">
          <div className="flex items-center justify-between border-b border-rule px-4 py-2.5">
            <div className="flex items-center gap-1">
              {(
                [
                  { id: "inspector", label: "Inspector" },
                  { id: "tape", label: "Live Tape" },
                  { id: "closing", label: "Closing Soon" },
                ] as { id: InspectorTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setInspectorTab(tab.id)}
                  className={cn(
                    "h-7 rounded-md px-2.5 text-xs transition-colors cursor-pointer",
                    inspectorTab === tab.id
                      ? "bg-paper-sunken font-medium text-ink"
                      : "text-ink-3 hover:text-ink"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-ink-3 uppercase">
              <Dot tone="ok" live />
              Live
            </span>
          </div>

          {inspectorTab === "inspector" ? (
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-ink font-mono text-xs font-medium text-paper">
                      {selectedPerson.initials}
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate font-serif text-lg leading-tight text-ink">
                        {selectedPerson.name}
                      </h2>
                      <p className="truncate font-mono text-[11px] text-ink-3">
                        {selectedPerson.role} · {selectedPerson.company}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-ink-2">
                    {selectedPerson.bio}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-md border border-rule bg-paper px-3 py-2">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                    Perpetual Trajectory Unit
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-medium text-ink">
                    {selectedPerson.trajectory.ticker} ·{" "}
                    {selectedPerson.trajectory.listedPct}% listed
                  </p>
                </div>
                <Link
                  href={`/person/${selectedPerson.slug}?view=trajectory`}
                  className="inline-flex h-7 items-center gap-1 rounded-md bg-ink px-2.5 text-xs font-medium text-paper transition-opacity hover:opacity-90"
                >
                  <span>Open Terminal</span>
                  <ArrowUpRight className="size-3" />
                </Link>
              </div>

              <div>
                <p className="mb-2 font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                  Milestone Contracts ({selectedPerson.milestones.length})
                </p>
                <div className="space-y-2">
                  {selectedPerson.milestones.map((m) => (
                    <InspectorMilestoneItem
                      key={m.id}
                      person={selectedPerson}
                      milestone={m}
                      onQuickTrade={setQuickTrade}
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : inspectorTab === "tape" ? (
            <div className="flex-1 overflow-y-auto">
              <LiveOrderTapePanel />
            </div>
          ) : (
            <div className="flex-1 divide-y divide-rule overflow-y-auto">
              {closingSoonList.map(({ person, milestone }) => (
                <div
                  key={milestone.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">
                      {milestone.title}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] text-ink-3">
                      <Clock className="size-3" />
                      <span>{milestone.closes}</span>
                      <span>·</span>
                      <span>{person.name}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setQuickTrade({ person, milestone, side: "Yes" })
                    }
                    className="h-7 shrink-0 rounded border border-rule-strong bg-paper px-2.5 font-mono text-[11px] font-medium text-ink hover:border-signal hover:text-signal cursor-pointer"
                  >
                    Trade
                  </button>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      <QuickTradeDrawer
        target={quickTrade}
        onClose={() => setQuickTrade(null)}
      />
    </div>
  )
}
