"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  BarChart3,
  FileText,
  FlaskConical,
  Home,
  Layers,
  MoonIcon,
  PanelLeftIcon,
  RotateCcw,
  SearchIcon,
  Sparkles,
  SunIcon,
  Tv,
  Wallet,
  XIcon,
} from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import type { EarlyAccessRole } from "./data"
import {
  PERSON_PROFILES,
  formatCurrency,
  getPersonBySlug,
  type PersonProfile,
} from "./market-catalog"
import { EarlyAccessModal, FounderPreviewModal } from "./modals"
import { OnboardingModal } from "./onboarding-modal"
import { Dot, Kbd } from "./primitives"
import {
  useMilestonePrice,
  usePortfolioValuation,
  usePreflop,
} from "./store"

const WatchlistNavRow = React.memo(function WatchlistNavRow({
  person,
  active,
  collapsed,
  onNavigate,
}: {
  person: PersonProfile
  active: boolean
  collapsed: boolean
  onNavigate?: () => void
}) {
  const lead = person.milestones[0]!
  const yesCents = useMilestonePrice(lead.id, lead.baseYesCents)

  return (
    <li>
      <Link
        href={`/person/${person.slug}`}
        onClick={onNavigate}
        title={collapsed ? `${person.name} (${yesCents}¢)` : undefined}
        className={cn(
          "flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors",
          active
            ? "bg-paper-sunken font-medium text-ink"
            : "text-ink-2 hover:bg-paper-sunken/70 hover:text-ink"
        )}
      >
        <span className="inline-flex size-4 shrink-0 items-center justify-center rounded bg-paper-sunken font-mono text-[9px] font-medium text-ink-2 border border-rule">
          {person.initials}
        </span>
        {!collapsed ? (
          <>
            <span className="flex-1 truncate">{person.name}</span>
            <span className="font-mono text-[10px] text-signal tabular-nums">
              {yesCents}¢
            </span>
          </>
        ) : null}
      </Link>
    </li>
  )
})

function HeaderEquityPill() {
  const { totalEquity, netPnl } = usePortfolioValuation()

  return (
    <Link
      href="/portfolio"
      className="hidden h-8 items-center gap-2 rounded-md border border-rule bg-paper-raised px-2.5 font-mono text-[11px] text-ink transition-colors hover:border-rule-strong sm:inline-flex tabular-nums"
    >
      <span className="text-ink-3">EQ</span>
      <span className="font-medium text-ink">{formatCurrency(totalEquity, 0)}</span>
      {netPnl !== 0 ? (
        <span
          className={cn(
            "text-[10px]",
            netPnl >= 0 ? "text-ok" : "text-signal"
          )}
        >
          {netPnl >= 0 ? "+" : ""}
          {formatCurrency(netPnl, 0)}
        </span>
      ) : null}
    </Link>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const {
    user,
    milestonePositions,
    trajectoryPositions,
    openOnboarding,
    resetAccount,
    getMilestoneYesCents,
  } = usePreflop()

  const [collapsed, setCollapsed] = React.useState(false)
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [dark, setDark] = React.useState(false)
  const [cmdOpen, setCmdOpen] = React.useState(false)
  const [cmdQuery, setCmdQuery] = React.useState("")
  const [earlyAccessOpen, setEarlyAccessOpen] = React.useState(false)
  const [earlyAccessRole, setEarlyAccessRole] =
    React.useState<EarlyAccessRole>("back")
  const [letterOpen, setLetterOpen] = React.useState(false)

  // Hydrate theme preference cleanly after mount (zero SSR mismatch)
  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem("pf-theme")
      if (saved === "dark") {
        setDark(true)
        document.documentElement.classList.add("dark")
      }
    } catch {
      // Ignore
    }
    return () => {
      // Keep landing page crisp light when leaving dashboard
      document.documentElement.classList.remove("dark")
    }
  }, [])

  const toggleTheme = React.useCallback(() => {
    setDark((prev) => {
      const next = !prev
      document.documentElement.classList.toggle("dark", next)
      try {
        window.localStorage.setItem("pf-theme", next ? "dark" : "light")
      } catch {
        // Ignore
      }
      return next
    })
  }, [])

  // Global Cmd+K / Ctrl+K shortcut
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setCmdOpen((v) => !v)
      } else if (e.key === "Escape") {
        setCmdOpen(false)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const openPositionsCount =
    milestonePositions.length + trajectoryPositions.length

  const watchedPeople = React.useMemo(
    () => PERSON_PROFILES.filter((p) => user.watchlist.includes(p.slug)),
    [user.watchlist]
  )

  const personSlug = pathname.startsWith("/person/")
    ? pathname.replace("/person/", "").split("/")[0]
    : null
  const activePerson = personSlug ? getPersonBySlug(personSlug) : undefined

  const currentTitle = pathname.startsWith("/booth")
    ? "SoHo Live People Exchange · Floor 01"
    : pathname.startsWith("/genesis")
      ? "Milestone Genesis Engine"
      : pathname.startsWith("/portfolio")
        ? "Portfolio & Fill Ledger"
        : pathname.startsWith("/raise")
          ? "Raise & Direct List Studio"
          : activePerson
            ? `${activePerson.name} (${activePerson.trajectory.ticker})`
            : "Live Markets Matrix"

  const quickCommands = React.useMemo(() => {
    const q = cmdQuery.trim().toLowerCase()
    const base = [
      { label: "Open NYC Pop-Up Exchange Booth (Jumbotron + QR Funnel)", href: "/booth", hint: "Growth Live" },
      { label: "Open Milestone Genesis Engine (Cold-Start Pricing)", href: "/genesis", hint: "Genesis" },
      { label: "Open Live Markets Matrix (40 Contracts)", href: "/markets", hint: "Exchange" },
      { label: "Open Portfolio & Mark-to-Market Ledger", href: "/portfolio", hint: "Portfolio" },
      { label: "Open Raise & Direct List Studio (≤25% Cap)", href: "/raise", hint: "Issuance" },
      ...PERSON_PROFILES.map((p) => {
        const lead = p.milestones[0]!
        const yes = getMilestoneYesCents(lead.id, lead.baseYesCents)
        return {
          label: `${p.name} — ${p.company} (${p.trajectory.ticker})`,
          href: `/person/${p.slug}`,
          hint: `${yes}¢ Yes`,
        }
      }),
    ]
    if (!q) return base.slice(0, 10)
    return base.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q)
    )
  }, [cmdQuery, getMilestoneYesCents])

  const renderSidebarBody = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col bg-paper-raised text-ink">
      {/* Workspace Brand Block (Exact Cityverse Spec) */}
      <div className="border-b border-rule px-3 py-3">
        <Link
          href="/markets"
          onClick={onNavigate}
          className="flex items-center gap-2.5"
        >
          <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-ink font-serif text-[15px] font-medium text-paper">
            P
          </span>
          {!collapsed ? (
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[13px] font-semibold text-ink">
                Preflop
              </p>
              <p className="truncate font-mono text-[10px] text-ink-3">
                Human Capital · $100K Sim
              </p>
            </div>
          ) : null}
        </Link>
      </div>

      {/* Navigation Groups */}
      <nav
        aria-label="Primary navigation"
        className="flex-1 space-y-5 overflow-y-auto px-2 py-3"
      >
        {/* Group 1: Exchange */}
        <div>
          {!collapsed ? (
            <p className="mb-1.5 px-2 font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
              Exchange
            </p>
          ) : null}
          <ul className="space-y-0.5">
            <li>
              <Link
                href="/markets"
                onClick={onNavigate}
                title={collapsed ? "Live Markets" : undefined}
                className={cn(
                  "flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors",
                  pathname === "/markets" || pathname.startsWith("/person/")
                    ? "bg-paper-sunken font-medium text-ink"
                    : "text-ink-2 hover:bg-paper-sunken/70 hover:text-ink"
                )}
              >
                <BarChart3
                  className="size-4 shrink-0 text-ink-3"
                  strokeWidth={1.75}
                />
                {!collapsed ? (
                  <>
                    <span className="flex-1 truncate">Live Markets</span>
                    <span className="font-mono text-[10px] text-ink-3 tabular-nums">
                      40
                    </span>
                  </>
                ) : null}
              </Link>
            </li>
            <li>
              <Link
                href="/portfolio"
                onClick={onNavigate}
                title={collapsed ? "Portfolio & P&L" : undefined}
                className={cn(
                  "flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors",
                  pathname.startsWith("/portfolio")
                    ? "bg-paper-sunken font-medium text-ink"
                    : "text-ink-2 hover:bg-paper-sunken/70 hover:text-ink"
                )}
              >
                <Wallet
                  className="size-4 shrink-0 text-ink-3"
                  strokeWidth={1.75}
                />
                {!collapsed ? (
                  <>
                    <span className="flex-1 truncate">Portfolio &amp; P&amp;L</span>
                    <span className="font-mono text-[10px] text-ink-3 tabular-nums">
                      {openPositionsCount}
                    </span>
                  </>
                ) : null}
              </Link>
            </li>
          </ul>
        </div>

        {/* Group 2: Market Formation & Issuance (Signal Accent like Cityverse SpecGraph) */}
        <div>
          {!collapsed ? (
            <p className="mb-1.5 px-2 font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
              Market Formation
            </p>
          ) : null}
          <ul className="space-y-0.5">
            <li>
              <Link
                href="/genesis"
                onClick={onNavigate}
                title={collapsed ? "Milestone Genesis Engine" : undefined}
                className={cn(
                  "flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors",
                  pathname.startsWith("/genesis")
                    ? "bg-paper-sunken font-medium text-ink"
                    : "text-ink-2 hover:bg-paper-sunken/70 hover:text-ink"
                )}
              >
                <FlaskConical
                  className="size-4 shrink-0 text-signal"
                  strokeWidth={1.75}
                />
                {!collapsed ? (
                  <>
                    <span className="flex-1 truncate">Milestone Genesis</span>
                    <span className="font-mono text-[10px] text-signal tabular-nums">
                      v1.2
                    </span>
                  </>
                ) : null}
              </Link>
            </li>
            <li>
              <Link
                href="/raise"
                onClick={onNavigate}
                title={collapsed ? "Raise & Direct List" : undefined}
                className={cn(
                  "flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors",
                  pathname.startsWith("/raise")
                    ? "bg-paper-sunken font-medium text-ink"
                    : "text-ink-2 hover:bg-paper-sunken/70 hover:text-ink"
                )}
              >
                <Layers
                  className="size-4 shrink-0 text-signal"
                  strokeWidth={1.75}
                />
                {!collapsed ? (
                  <>
                    <span className="flex-1 truncate">Raise &amp; Direct List</span>
                    <span className="font-mono text-[10px] text-signal tabular-nums">
                      ≤25%
                    </span>
                  </>
                ) : null}
              </Link>
            </li>
            <li>
              <Link
                href="/booth"
                onClick={onNavigate}
                title={collapsed ? "NYC Pop-Up Booth" : undefined}
                className={cn(
                  "flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors",
                  pathname.startsWith("/booth")
                    ? "bg-paper-sunken font-medium text-ink"
                    : "text-ink-2 hover:bg-paper-sunken/70 hover:text-ink"
                )}
              >
                <Tv
                  className="size-4 shrink-0 text-ok"
                  strokeWidth={1.75}
                />
                {!collapsed ? (
                  <>
                    <span className="flex-1 truncate">NYC Pop-Up Booth</span>
                    <span className="font-mono text-[10px] text-ok tabular-nums">
                      LIVE
                    </span>
                  </>
                ) : null}
              </Link>
            </li>
          </ul>
        </div>

        {/* Group 3: Watchlist */}
        <div>
          {!collapsed ? (
            <p className="mb-1.5 px-2 font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
              Watchlist ({watchedPeople.length})
            </p>
          ) : null}
          <ul className="space-y-0.5">
            {watchedPeople.map((person) => (
              <WatchlistNavRow
                key={person.slug}
                person={person}
                active={pathname === `/person/${person.slug}`}
                collapsed={collapsed}
                onNavigate={onNavigate}
              />
            ))}
          </ul>
        </div>

        {/* Group 4: Workspace & Governance */}
        <div>
          {!collapsed ? (
            <p className="mb-1.5 px-2 font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
              Workspace
            </p>
          ) : null}
          <ul className="space-y-0.5">
            <li>
              <button
                type="button"
                onClick={() => {
                  onNavigate?.()
                  setLetterOpen(true)
                }}
                className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-[13px] text-ink-2 transition-colors hover:bg-paper-sunken/70 hover:text-ink cursor-pointer"
              >
                <FileText
                  className="size-4 shrink-0 text-ink-3"
                  strokeWidth={1.75}
                />
                {!collapsed ? (
                  <span className="flex-1 truncate">Founder Letter</span>
                ) : null}
              </button>
            </li>
            <li>
              <Link
                href="/"
                onClick={onNavigate}
                className="flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] text-ink-2 transition-colors hover:bg-paper-sunken/70 hover:text-ink"
              >
                <Home
                  className="size-4 shrink-0 text-ink-3"
                  strokeWidth={1.75}
                />
                {!collapsed ? (
                  <span className="flex-1 truncate">Overview Page</span>
                ) : null}
              </Link>
            </li>
          </ul>
        </div>

        {/* Editorial Core Invariant Box (Exact Cityverse Pattern) */}
        {!collapsed ? (
          <div className="mx-1 rounded-md border border-rule bg-paper px-3 py-2.5">
            <p className="font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
              Settlement Invariant
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-2">
              Binary contracts settle{" "}
              <span className="font-medium text-ok">$1.00 Yes</span> or{" "}
              <span className="font-medium text-signal">$0.00 No</span> on
              verified public milestones. Covenants strictly capped at{" "}
              <span className="font-medium text-ink">≤25%</span>.
            </p>
          </div>
        ) : null}
      </nav>

      {/* Footer Telemetry, Account & Theme Toggle */}
      <div className="space-y-1.5 border-t border-rule px-2.5 py-2.5">
        {user.onboarded ? (
          <div className="flex items-center justify-between gap-1 rounded-md px-2 py-1.5 font-mono text-[11px] text-ink-3">
            <div className="flex min-w-0 items-center gap-2">
              <Dot tone="ok" live />
              {!collapsed ? (
                <span className="truncate text-ink">{user.name}</span>
              ) : null}
            </div>
            {!collapsed ? (
              <button
                type="button"
                onClick={resetAccount}
                title="Reset $100K paper desk"
                className="inline-flex size-6 items-center justify-center rounded text-ink-3 hover:bg-paper-sunken hover:text-ink cursor-pointer"
              >
                <RotateCcw className="size-3" />
              </button>
            ) : null}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              onNavigate?.()
              openOnboarding("back")
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-md bg-ink px-2.5 py-1.5 text-xs font-medium text-paper transition-opacity hover:opacity-90 cursor-pointer"
          >
            <Sparkles className="size-3.5 shrink-0" strokeWidth={1.75} />
            {!collapsed ? <span>Activate $100K Desk</span> : null}
          </button>
        )}

        <div className="flex items-center justify-between px-1">
          {!collapsed ? (
            <button
              type="button"
              onClick={() => {
                setEarlyAccessRole("back")
                setEarlyAccessOpen(true)
              }}
              className="flex items-center gap-1.5 font-mono text-[10px] text-ink-3 hover:text-ink transition-colors cursor-pointer"
            >
              <Dot tone="ok" />
              <span>Paper Desk · Live Feed</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              dark ? "Switch to light paper theme" : "Switch to dark ink theme"
            }
            className="inline-flex size-7 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-paper-sunken hover:text-ink cursor-pointer"
          >
            {dark ? (
              <SunIcon className="size-3.5" />
            ) : (
              <MoonIcon className="size-3.5" />
            )}
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="cityverse-shell flex min-h-dvh w-full bg-paper text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-ink focus:px-3 focus:py-1.5 focus:text-xs focus:text-paper"
      >
        Skip to main content
      </a>

      {/* Desktop Left Sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 border-r border-rule transition-[width] duration-200 lg:block",
          collapsed ? "w-14" : "w-60"
        )}
      >
        {renderSidebarBody()}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden
          />
          <div className="relative z-10 h-full w-64 border-r border-rule bg-paper-raised">
            {renderSidebarBody(() => setMobileOpen(false))}
          </div>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center gap-2 border-b border-rule bg-paper/90 px-3 backdrop-blur-sm sm:px-5">
          <button
            type="button"
            onClick={() => {
              if (window.innerWidth < 1024) setMobileOpen(true)
              else setCollapsed((c) => !c)
            }}
            aria-label="Toggle navigation sidebar"
            className="-ml-1 inline-flex size-8 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-paper-sunken hover:text-ink cursor-pointer"
          >
            <PanelLeftIcon className="size-4" strokeWidth={1.75} />
          </button>
          <span aria-hidden className="h-4 w-px bg-rule" />

          <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
            <ol className="flex min-w-0 items-center gap-1.5 text-[13px]">
              <li className="hidden text-ink-3 sm:block">
                <Link href="/markets" className="hover:text-ink transition-colors">
                  Preflop Exchange
                </Link>
              </li>
              <li aria-hidden className="hidden text-ink-3 sm:block">
                /
              </li>
              <li aria-current="page" className="truncate font-medium text-ink">
                {currentTitle}
              </li>
            </ol>
          </nav>

          <HeaderEquityPill />

          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="inline-flex h-8 items-center gap-2 rounded-md border border-rule bg-paper-raised pr-1.5 pl-2.5 text-[13px] text-ink-3 transition-colors hover:border-rule-strong hover:text-ink-2 sm:w-64 cursor-pointer"
          >
            <SearchIcon className="size-3.5" strokeWidth={2} />
            <span className="hidden flex-1 text-left sm:inline">
              Jump to market or ticker…
            </span>
            <span className="hidden gap-0.5 sm:flex">
              <Kbd>⌘</Kbd>
              <Kbd>K</Kbd>
            </span>
          </button>
        </header>

        <main id="main-content" className="flex min-h-0 flex-1 flex-col">
          {children}
        </main>
      </div>

      {/* Lightweight On-Demand Command Palette Modal (Exact Cityverse Spec) */}
      {cmdOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quick navigation"
          className="fixed inset-0 z-50 flex items-start justify-center bg-ink/35 px-4 pt-24"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-lg border border-rule bg-paper-raised shadow-[0_18px_44px_-18px_rgb(21_20_18/0.4)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-rule px-3.5 py-2.5">
              <SearchIcon className="size-4 text-ink-3" strokeWidth={1.75} />
              <input
                type="text"
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Type a founder, ticker, or workspace view…"
                aria-label="Filter commands"
                className="flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-3"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                aria-label="Close command menu"
                className="inline-flex size-6 items-center justify-center rounded text-ink-3 hover:bg-paper-sunken hover:text-ink cursor-pointer"
              >
                <XIcon className="size-3.5" />
              </button>
            </div>
            <ul className="max-h-80 divide-y divide-rule overflow-y-auto py-1">
              {quickCommands.length === 0 ? (
                <li className="px-4 py-6 text-center font-mono text-xs text-ink-3">
                  No matching markets or views.
                </li>
              ) : (
                quickCommands.map((cmd) => (
                  <li key={cmd.href}>
                    <button
                      type="button"
                      onClick={() => {
                        setCmdOpen(false)
                        setCmdQuery("")
                        router.push(cmd.href)
                      }}
                      className="flex w-full items-center justify-between px-4 py-2.5 text-left text-[13px] text-ink-2 transition-colors hover:bg-paper-sunken hover:text-ink cursor-pointer"
                    >
                      <span className="truncate pr-3">{cmd.label}</span>
                      <span className="shrink-0 font-mono text-[10px] tracking-[0.06em] text-ink-3 uppercase tabular-nums">
                        {cmd.hint}
                      </span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      ) : null}

      <OnboardingModal />
      <EarlyAccessModal
        open={earlyAccessOpen}
        onOpenChange={setEarlyAccessOpen}
        defaultRole={earlyAccessRole}
        selectedPick={null}
      />
      <FounderPreviewModal
        open={letterOpen}
        onOpenChange={setLetterOpen}
        initialTab="letter"
        onOpenEarlyAccess={(role) => {
          setEarlyAccessRole(role ?? "back")
          setEarlyAccessOpen(true)
        }}
      />
    </div>
  )
}
