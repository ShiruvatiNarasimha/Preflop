"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowUpRight, ShieldCheck, XIcon } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import {
  formatCurrency,
  formatMultiplier,
  type FullMilestone,
  type PersonProfile,
} from "./market-catalog"
import { Pill } from "./primitives"
import { useMilestonePrice, usePreflop } from "./store"

export interface QuickTradeTarget {
  person: PersonProfile
  milestone: FullMilestone
  side: "Yes" | "No"
}

interface QuickTradeDrawerProps {
  target: QuickTradeTarget | null
  onClose: () => void
}

const PRESET_STAKES = [100, 500, 1000, 2500] as const

function QuickTradeBody({
  target,
  onClose,
}: {
  target: QuickTradeTarget
  onClose: () => void
}) {
  const { cashBalance, buyMilestone } = usePreflop()
  const { person, milestone } = target
  const [side, setSide] = React.useState<"Yes" | "No">(target.side)
  const [stakeStr, setStakeStr] = React.useState("500")

  React.useEffect(() => {
    setSide(target.side)
    setStakeStr("500")
  }, [target.milestone.id, target.side])

  const yesCents = useMilestonePrice(milestone.id, milestone.baseYesCents)
  const noCents = 100 - yesCents
  const execCents = side === "Yes" ? yesCents : noCents
  const stake = Math.max(0, Number(stakeStr) || 0)
  const contracts = Math.floor(stake / (execCents / 100 + 0.01))
  const notional = contracts * (execCents / 100)
  const fee = contracts * 0.01
  const totalCost = notional + fee
  const maxPayout = contracts * 1.0
  const estProfit = Math.max(0, maxPayout - totalCost)
  const roiPct = totalCost > 0 ? (estProfit / totalCost) * 100 : 0

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault()
    const ok = buyMilestone({
      person,
      milestone,
      side,
      stakeUsd: stake,
    })
    if (ok) {
      onClose()
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Trade ${milestone.title}`}
      className="fixed inset-0 z-50 flex justify-end bg-ink/35"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-[430px] flex-col border-l border-rule bg-paper-raised text-ink shadow-[0_18px_44px_-18px_rgb(21_20_18/0.4)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-rule px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex size-6 shrink-0 items-center justify-center rounded bg-ink font-mono text-[10px] font-medium text-paper">
                {person.initials}
              </span>
              <span className="truncate font-mono text-[11px] text-ink-3">
                {person.name} · {person.trajectory.ticker}
              </span>
              <Pill tone="muted">{person.category}</Pill>
            </div>
            <h2 className="mt-2 font-serif text-xl leading-snug text-ink">
              {milestone.title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-2">
              {milestone.question}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ticket"
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-ink-3 hover:bg-paper-sunken hover:text-ink cursor-pointer"
          >
            <XIcon className="size-4" />
          </button>
        </div>

        <form
          onSubmit={handlePlaceOrder}
          className="flex flex-1 flex-col justify-between gap-5 overflow-y-auto p-5"
        >
          <div className="space-y-5">
            {/* Side Picker */}
            <div>
              <p className="mb-2 font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                Choose Outcome
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSide("Yes")}
                  className={cn(
                    "rounded-lg border p-3 text-left transition-colors cursor-pointer tabular-nums",
                    side === "Yes"
                      ? "border-ok bg-ok/10"
                      : "border-rule bg-paper hover:border-rule-strong"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "font-mono text-[11px] font-medium uppercase",
                        side === "Yes" ? "text-ok" : "text-ink-2"
                      )}
                    >
                      Yes
                    </span>
                    <span className="font-mono text-[10px] text-ink-3">
                      {formatMultiplier(yesCents)}
                    </span>
                  </div>
                  <div className="mt-1 text-xl font-semibold text-ink">
                    {yesCents}¢
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSide("No")}
                  className={cn(
                    "rounded-lg border p-3 text-left transition-colors cursor-pointer tabular-nums",
                    side === "No"
                      ? "border-signal bg-signal-soft"
                      : "border-rule bg-paper hover:border-rule-strong"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "font-mono text-[11px] font-medium uppercase",
                        side === "No" ? "text-signal" : "text-ink-2"
                      )}
                    >
                      No
                    </span>
                    <span className="font-mono text-[10px] text-ink-3">
                      {formatMultiplier(noCents)}
                    </span>
                  </div>
                  <div className="mt-1 text-xl font-semibold text-ink">
                    {noCents}¢
                  </div>
                </button>
              </div>
            </div>

            {/* Stake Amount */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="quick-stake-input"
                  className="font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase"
                >
                  Order Amount (USD)
                </label>
                <span className="font-mono text-[11px] text-ink-3 tabular-nums">
                  Cash: {formatCurrency(cashBalance)}
                </span>
              </div>

              <div className="relative">
                <span className="absolute top-1/2 left-3 -translate-y-1/2 font-mono text-sm text-ink-3">
                  $
                </span>
                <input
                  id="quick-stake-input"
                  type="number"
                  min={5}
                  step={5}
                  value={stakeStr}
                  onChange={(e) => setStakeStr(e.target.value)}
                  className="h-10 w-full rounded-md border border-rule-strong bg-paper pr-3 pl-7 font-mono text-sm font-medium text-ink tabular-nums outline-none focus:border-signal"
                />
              </div>

              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {PRESET_STAKES.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setStakeStr(String(amt))}
                    className={cn(
                      "h-7 rounded-md font-mono text-[11px] transition-colors cursor-pointer tabular-nums",
                      Number(stakeStr) === amt
                        ? "bg-ink font-medium text-paper"
                        : "border border-rule bg-paper text-ink-2 hover:border-rule-strong hover:text-ink"
                    )}
                  >
                    ${amt.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {/* Order Breakdown */}
            <div className="space-y-2 rounded-md border border-rule bg-paper p-3.5 text-xs tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-ink-3">Estimated contracts</span>
                <span className="font-mono font-medium text-ink">
                  {contracts.toLocaleString()} {side}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-3">Avg price per contract</span>
                <span className="font-mono font-medium text-ink">
                  {execCents}¢
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-3">Clearing fee (1¢/contract)</span>
                <span className="font-mono text-ink-2">
                  {formatCurrency(fee)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-rule pt-2">
                <span className="font-medium text-ink">
                  Max payout if {side}
                </span>
                <span className="font-mono">
                  <span className="font-semibold text-ink">
                    {formatCurrency(maxPayout)}
                  </span>
                  <span className="ml-1.5 text-[11px] font-medium text-ok">
                    +{roiPct.toFixed(1)}%
                  </span>
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-md border border-rule bg-paper px-3 py-2.5 text-xs leading-relaxed text-ink-2">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-signal" />
              <span>
                Closes {milestone.closes} · 23:59 UTC. Resolves Yes on public
                confirmation ({milestone.verificationSource}).
              </span>
            </div>
          </div>

          <div className="space-y-2 border-t border-rule pt-4">
            <button
              type="submit"
              disabled={contracts < 1 || totalCost > cashBalance}
              className="h-9 w-full rounded-md bg-ink text-[13px] font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-40 cursor-pointer"
            >
              Buy {contracts.toLocaleString()} {side} ·{" "}
              {formatCurrency(totalCost)}
            </button>

            <Link
              href={`/person/${person.slug}?milestone=${milestone.id}`}
              onClick={onClose}
              className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-rule-strong bg-paper-raised text-xs text-ink-2 transition-colors hover:border-ink-3 hover:text-ink"
            >
              <span>Open Full Terminal</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}

export function QuickTradeDrawer({ target, onClose }: QuickTradeDrawerProps) {
  if (!target) return null
  return <QuickTradeBody target={target} onClose={onClose} />
}
