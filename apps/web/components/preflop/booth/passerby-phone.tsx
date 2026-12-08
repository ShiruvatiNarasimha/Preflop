"use client"

import * as React from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Lock,
  Share2,
  ShieldCheck,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@workspace/ui/lib/utils"
import { PreflopWordmark } from "@/components/preflop/brand-marks"
import { Dot, Pill } from "@/components/preflop/primitives"
import type {
  BoothIssuer,
  BoothTradeEvent,
  BoothWaitlistSignup,
  ExecuteBoothTradeInput,
  SubmitBoothWaitlistInput,
} from "@/lib/booth/booth-types"
import { BoothQrCode } from "./booth-qr"
import type { PasserbyPosition } from "./use-booth-live"

interface PasserbyPhoneProps {
  issuers: BoothIssuer[]
  selectedIssuer: BoothIssuer
  onSelectIssuer: (slug: string) => void
  armedSide?: "YES" | "NO"
  creditsBalance: number
  positions: PasserbyPosition[]
  lockedEmail: string | null
  referralCode: string | null
  backerNumber: number | null
  origin: string
  standaloneMobile?: boolean
  onExecuteTrade: (
    input: ExecuteBoothTradeInput
  ) => Promise<{ ok: boolean; trade?: BoothTradeEvent }>
  onLockWaitlist: (
    input: SubmitBoothWaitlistInput
  ) => Promise<BoothWaitlistSignup>
  onShareReceipt: () => Promise<void>
  onTopUpCredits: () => void
}

const STAKE_PRESETS = [50, 100, 250, 500] as const

export function PasserbyPhone({
  issuers,
  selectedIssuer,
  onSelectIssuer,
  armedSide,
  creditsBalance,
  positions,
  lockedEmail,
  referralCode,
  backerNumber,
  origin,
  standaloneMobile = false,
  onExecuteTrade,
  onLockWaitlist,
  onShareReceipt,
  onTopUpCredits,
}: PasserbyPhoneProps) {
  const [instrument, setInstrument] = React.useState<"Milestone" | "Trajectory">(
    "Milestone"
  )
  const [side, setSide] = React.useState<"YES" | "NO">("YES")
  const [stake, setStake] = React.useState<number>(250)
  const [handle, setHandle] = React.useState<string>("")
  const [lastFill, setLastFill] = React.useState<BoothTradeEvent | null>(null)
  const [previewCert, setPreviewCert] = React.useState<boolean>(false)

  const [wlName, setWlName] = React.useState<string>("")
  const [wlEmail, setWlEmail] = React.useState<string>("")
  const [copiedReceipt, setCopiedReceipt] = React.useState<boolean>(false)

  React.useEffect(() => {
    if (armedSide) {
      setInstrument("Milestone")
      setSide(armedSide)
      setLastFill(null)
    }
  }, [armedSide, selectedIssuer.slug])

  React.useEffect(() => {
    if (positions.length === 0) {
      setLastFill(null)
      setPreviewCert(false)
    }
  }, [positions.length])

  React.useEffect(() => {
    if (creditsBalance > 0 && stake > creditsBalance) {
      const affordable =
        [...STAKE_PRESETS].reverse().find((s) => s <= creditsBalance) ??
        creditsBalance
      setStake(affordable)
    }
  }, [creditsBalance, stake])

  const noCents = 100 - selectedIssuer.yesCents
  const activeCents = side === "YES" ? selectedIssuer.yesCents : noCents
  const contractsCount = Math.max(
    1,
    Math.round((stake / Math.max(8, activeCents)) * 100)
  )
  const estPayout =
    instrument === "Milestone" ? contractsCount : Math.round(stake * 1.32)
  const netUpside = Math.max(0, estPayout - stake)
  const upsidePct = ((netUpside / Math.max(1, stake)) * 100).toFixed(1)

  const qrScanUrl = `${origin}/booth/scan/${selectedIssuer.slug}`

  const handleTradeClick = async () => {
    const effectiveSide = instrument === "Trajectory" ? "UNITS" : side
    const res = await onExecuteTrade({
      issuerSlug: selectedIssuer.slug,
      instrument,
      side: effectiveSide,
      stakeCredits: stake,
      traderHandle: handle.trim() || undefined,
      traderSource: "QR Street Scan",
    })
    if (res.ok && res.trade) {
      setLastFill(res.trade)
      setPreviewCert(false)
      toast.success(
        `Cleared Floor 01: ${res.trade.ticker} ${res.trade.side} @ ${res.trade.priceDisplay}`
      )
    }
  }

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!wlEmail.trim() || !wlEmail.includes("@")) {
      toast.error("Please enter a valid email address.")
      return
    }
    const signup = await onLockWaitlist({
      name: wlName.trim() || handle.trim() || "SoHo Backer",
      email: wlEmail.trim(),
      backedTicker: lastFill?.ticker || selectedIssuer.ticker,
      backedSide: lastFill
        ? `${lastFill.side} @ ${lastFill.priceDisplay}`
        : `YES @ ${selectedIssuer.yesCents}¢`,
    })
    setPreviewCert(true)
    toast.success(
      `Waitlist position locked (${signup.referralCode}) · +$500 grant added`
    )
  }

  const handleCopyViralPost = async () => {
    const ticker = lastFill?.ticker || selectedIssuer.ticker
    const name = lastFill?.issuerName || selectedIssuer.name
    const price = lastFill?.priceDisplay || `${selectedIssuer.yesCents}¢`
    const ref = referralCode || "SOHO-01"
    const shareUrl = `${origin}/booth/scan/${selectedIssuer.slug}?ref=${ref}`
    const text = `Backed ${name} (${ticker}) @ ${price} on the @Preflop SoHo Street Exchange.\n\nTake the other side with $1,000 exhibition credits: ${shareUrl}`

    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // Clipboard fallback
    }
    setCopiedReceipt(true)
    await onShareReceipt()
    toast.success("Share text & referral link copied to clipboard.")
    setTimeout(() => setCopiedReceipt(false), 2400)
  }

  return (
    <aside
      aria-label="Street QR Order Ticket"
      className={cn(
        "flex flex-col bg-paper-raised text-ink",
        standaloneMobile
          ? "mx-auto min-h-screen w-full max-w-[460px] border-x border-rule"
          : "w-full"
      )}
    >
      {/* 1. Top Ticket Header & Grant Balance */}
      <div className="flex items-center justify-between border-b border-rule px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Dot tone="ok" live />
          <span className="font-mono text-[10.5px] tracking-[0.08em] text-ink-3 uppercase">
            {standaloneMobile ? "SoHo Mobile Street Pass" : "Street QR Order Desk"}
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
          <span className="text-ink-3">Grant</span>
          <strong className="font-semibold text-ink">
            ${creditsBalance.toLocaleString()}.00
          </strong>
          {creditsBalance < 200 ? (
            <button
              type="button"
              onClick={onTopUpCredits}
              className="rounded border border-rule-strong bg-paper px-1.5 py-0.5 text-[10px] font-medium text-ink hover:bg-paper-sunken cursor-pointer"
            >
              +$500
            </button>
          ) : null}
        </div>
      </div>

      {/* Mobile-only horizontal desk selector */}
      {standaloneMobile ? (
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-rule bg-paper px-4 py-2.5 no-scrollbar">
          {issuers.map((issuer) => {
            const active = issuer.slug === selectedIssuer.slug
            return (
              <button
                key={issuer.slug}
                type="button"
                onClick={() => {
                  onSelectIssuer(issuer.slug)
                  setLastFill(null)
                }}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer tabular-nums",
                  active
                    ? "border-ink bg-ink text-paper"
                    : "border-rule bg-paper-raised text-ink-2 hover:border-rule-strong"
                )}
              >
                <span>{issuer.ticker}</span>
                <span className={active ? "text-paper/80" : "text-ok"}>
                  {issuer.yesCents}¢
                </span>
              </button>
            )
          })}
        </div>
      ) : null}

      {/* 2. Scannable Lanyard QR Stub (Desktop Inspector) */}
      {!standaloneMobile ? (
        <div className="border-b border-rule bg-paper px-5 py-3.5">
          <div className="flex items-center gap-3.5">
            <div className="shrink-0 rounded border border-rule bg-white p-1.5">
              <BoothQrCode value={qrScanUrl} size={62} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                  Desk Lanyard QR
                </span>
                <Link
                  href={`/booth/scan/${selectedIssuer.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 font-mono text-[10.5px] text-ink-2 underline decoration-rule-strong underline-offset-4 hover:text-ink"
                >
                  Mobile view
                  <ArrowUpRight className="size-3" />
                </Link>
              </div>
              <p className="mt-0.5 text-[13px] font-medium text-ink">
                {selectedIssuer.name}{" "}
                <span className="font-mono text-xs text-ink-3">
                  ({selectedIssuer.ticker})
                </span>
              </p>
              <p className="mt-0.5 text-[11.5px] leading-snug text-ink-3">
                Scan with phone camera to open this exact passerby ticket.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="border-b border-rule bg-paper px-5 py-4">
          <p className="font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
            {selectedIssuer.neighborhood} · {selectedIssuer.category}
          </p>
          <h1 className="mt-1 font-serif text-2xl text-ink">
            {selectedIssuer.name}{" "}
            <span className="font-mono text-sm text-ink-3">
              {selectedIssuer.ticker}
            </span>
          </h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
            &ldquo;{selectedIssuer.milestoneTitle}&rdquo;
          </p>
        </div>
      )}

      {/* 3. Order Ticket OR Perforated Street Conviction Certificate */}
      <div className="flex-1 space-y-4 p-5">
        <AnimatePresence mode="wait">
          {lastFill ? (
            <motion.div
              key="conviction-certificate"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="space-y-4"
            >
              {/* Perforated Archival Conviction Ticket */}
              <div className="relative overflow-hidden rounded-lg border border-rule-strong bg-paper">
                {/* Upper Certificate Body */}
                <div className="p-4">
                  <div className="flex items-center justify-between">
                    <PreflopWordmark className="h-3.5 text-ink" />
                    <span className="font-mono text-[10px] tracking-[0.08em] text-ok uppercase">
                      ● Cleared Floor 01
                    </span>
                  </div>

                  <div className="mt-3.5">
                    <p className="font-mono text-[9.5px] tracking-[0.08em] text-ink-3 uppercase">
                      SoHo Street Conviction Certificate
                    </p>
                    <h3 className="mt-1 font-serif text-[1.3rem] leading-tight text-ink">
                      {lastFill.issuerName}{" "}
                      <span className="font-mono text-xs text-ink-3">
                        {lastFill.ticker}
                      </span>
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-2 italic font-serif">
                      &ldquo;{selectedIssuer.milestoneTitle}&rdquo;
                    </p>
                  </div>

                  <div className="mt-3.5 grid grid-cols-3 gap-px overflow-hidden rounded border border-rule bg-rule font-mono tabular-nums">
                    <div className="bg-paper-raised px-2.5 py-2">
                      <p className="text-[9px] text-ink-3 uppercase">Position</p>
                      <p
                        className={cn(
                          "mt-0.5 text-xs font-semibold",
                          lastFill.side === "NO" ? "text-signal" : "text-ok"
                        )}
                      >
                        {lastFill.side} @ {lastFill.priceDisplay}
                      </p>
                    </div>
                    <div className="bg-paper-raised px-2.5 py-2">
                      <p className="text-[9px] text-ink-3 uppercase">Stake</p>
                      <p className="mt-0.5 text-xs font-semibold text-ink">
                        ${lastFill.stakeCredits}.00
                      </p>
                    </div>
                    <div className="bg-paper-raised px-2.5 py-2">
                      <p className="text-[9px] text-ink-3 uppercase">
                        Est. Payout
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-ok">
                        ${lastFill.payoutPotential}.00
                      </p>
                    </div>
                  </div>
                </div>

                {/* Die-Cut Perforated Tear Seam */}
                <div className="relative flex items-center">
                  <span
                    aria-hidden
                    className="-ml-2 size-4 shrink-0 rounded-full border border-rule-strong bg-paper-raised"
                  />
                  <div className="w-full border-t border-dashed border-rule-strong" />
                  <span
                    aria-hidden
                    className="-mr-2 size-4 shrink-0 rounded-full border border-rule-strong bg-paper-raised"
                  />
                </div>

                {/* Lower Stub: Waitlist Conversion Gate OR Locked Referral Pass */}
                <div className="bg-paper-sunken/55 p-4">
                  {!lockedEmail && !previewCert ? (
                    <form onSubmit={handleWaitlistSubmit} className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] font-semibold tracking-[0.06em] text-ink uppercase">
                          Lock Founding Backer Rank
                        </span>
                        <Pill tone="ok">+$500 Grant</Pill>
                      </div>
                      <p className="text-xs leading-relaxed text-ink-2">
                        Register your email to preserve this floor position for
                        Preflop launch and mint your referral pass.
                      </p>
                      <div className="grid grid-cols-1 gap-2">
                        <input
                          id="waitlist-name"
                          name="backerName"
                          aria-label="Name or handle"
                          type="text"
                          value={wlName}
                          onChange={(e) => setWlName(e.target.value)}
                          placeholder="Name or @handle"
                          className="h-8 w-full rounded border border-rule-strong bg-paper-raised px-2.5 text-xs text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none"
                        />
                        <input
                          id="waitlist-email"
                          name="backerEmail"
                          aria-label="Email address"
                          type="email"
                          required
                          value={wlEmail}
                          onChange={(e) => setWlEmail(e.target.value)}
                          placeholder="name@domain.com"
                          className="h-8 w-full rounded border border-rule-strong bg-paper-raised px-2.5 text-xs text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-ink px-3 text-xs font-medium text-paper transition-opacity hover:opacity-90 cursor-pointer"
                      >
                        <Lock className="size-3.5" />
                        Lock Position &amp; Join Waitlist
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewCert(true)}
                        className="block w-full text-center font-mono text-[10px] text-ink-3 underline underline-offset-4 hover:text-ink cursor-pointer"
                      >
                        Preview share stub without email →
                      </button>
                    </form>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-ok uppercase">
                            <CheckCircle2 className="size-3" />
                            {lockedEmail
                              ? `Backer #${backerNumber ?? 143} Verified`
                              : "Exhibition Share Stub"}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-ink-2">
                            Ref Code:{" "}
                            <strong className="text-ink">
                              {referralCode || "SOHO-LIVE"}
                            </strong>
                          </p>
                          <p className="mt-0.5 text-[11px] text-ink-3">
                            Friends scan to counter-trade with $1,000 credits.
                          </p>
                        </div>
                        <div className="shrink-0 rounded border border-rule bg-white p-1">
                          <BoothQrCode
                            value={`${qrScanUrl}?ref=${referralCode || "SOHO"}`}
                            size={50}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={handleCopyViralPost}
                          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-ink px-3 text-xs font-medium text-paper transition-opacity hover:opacity-90 cursor-pointer"
                        >
                          {copiedReceipt ? (
                            <>
                              <Check className="size-3.5" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Share2 className="size-3.5" />
                              Share Receipt
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setLastFill(null)}
                          className="inline-flex h-8 items-center justify-center rounded-md border border-rule-strong bg-paper-raised px-3 text-xs font-medium text-ink transition-colors hover:bg-paper cursor-pointer"
                        >
                          New Order
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="ticket-entry"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14 }}
              className="space-y-4"
            >
              {/* Segmented Instrument Control */}
              <div className="grid grid-cols-2 gap-1 rounded-md border border-rule bg-paper-sunken p-0.5">
                {(["Milestone", "Trajectory"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setInstrument(tab)}
                    className={cn(
                      "h-7 rounded text-xs transition-colors cursor-pointer",
                      instrument === tab
                        ? "bg-paper-raised font-medium text-ink shadow-2xs"
                        : "text-ink-3 hover:text-ink"
                    )}
                  >
                    {tab === "Milestone"
                      ? "Binary Milestone"
                      : `Trajectory (${selectedIssuer.ticker})`}
                  </button>
                ))}
              </div>

              {/* Outcome Side Selector */}
              {instrument === "Milestone" ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSide("YES")}
                    className={cn(
                      "flex flex-col items-start rounded-md border p-3 text-left transition-colors cursor-pointer tabular-nums",
                      side === "YES"
                        ? "border-ok bg-ok/10 text-ink"
                        : "border-rule bg-paper text-ink-2 hover:border-rule-strong"
                    )}
                  >
                    <div className="flex w-full items-center justify-between font-mono text-[10px] uppercase">
                      <span className="font-semibold text-ok">Buy Yes</span>
                      <span className="text-ink-3">
                        {(100 / Math.max(8, selectedIssuer.yesCents)).toFixed(2)}×
                      </span>
                    </div>
                    <span className="mt-1 font-mono text-xl font-semibold text-ink">
                      {selectedIssuer.yesCents}¢
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSide("NO")}
                    className={cn(
                      "flex flex-col items-start rounded-md border p-3 text-left transition-colors cursor-pointer tabular-nums",
                      side === "NO"
                        ? "border-signal bg-signal-soft text-ink"
                        : "border-rule bg-paper text-ink-2 hover:border-rule-strong"
                    )}
                  >
                    <div className="flex w-full items-center justify-between font-mono text-[10px] uppercase">
                      <span className="font-semibold text-signal">Buy No</span>
                      <span className="text-ink-3">
                        {(100 / Math.max(8, noCents)).toFixed(2)}×
                      </span>
                    </div>
                    <span className="mt-1 font-mono text-xl font-semibold text-ink">
                      {noCents}¢
                    </span>
                  </button>
                </div>
              ) : (
                <div className="rounded-md border border-rule bg-paper p-3 font-mono tabular-nums">
                  <div className="flex items-center justify-between text-[10px] text-ink-3 uppercase">
                    <span>Standardized Trajectory Unit</span>
                    <span>Cap ≤{selectedIssuer.incomeCapPct}% TEB</span>
                  </div>
                  <p className="mt-1 text-lg font-semibold text-ink">
                    {selectedIssuer.ticker} · $
                    {selectedIssuer.spotPrice.toFixed(2)}
                  </p>
                  <p className="mt-0.5 font-sans text-xs text-ink-3">
                    Conviction Score {selectedIssuer.convictionScore}/100 across
                    verified milestones.
                  </p>
                </div>
              )}

              {/* Stake Sizing */}
              <div>
                <div className="flex items-center justify-between font-mono text-[10.5px] text-ink-3 uppercase">
                  <span>Order Size (Credits)</span>
                  <span className="tabular-nums">Max ${creditsBalance}</span>
                </div>
                <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                  {STAKE_PRESETS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setStake(amt)}
                      className={cn(
                        "h-8 rounded border font-mono text-xs transition-colors cursor-pointer tabular-nums",
                        stake === amt
                          ? "border-ink bg-ink font-medium text-paper"
                          : "border-rule bg-paper text-ink-2 hover:border-rule-strong hover:text-ink"
                      )}
                    >
                      ${amt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Handle */}
              <div>
                <label
                  htmlFor="street-tape-handle"
                  className="block font-mono text-[10px] tracking-[0.07em] text-ink-3 uppercase"
                >
                  Floor Tape Handle (Optional)
                </label>
                <input
                  id="street-tape-handle"
                  name="traderHandle"
                  type="text"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  maxLength={22}
                  placeholder="e.g. soho_alex"
                  className="mt-1 h-8 w-full rounded border border-rule-strong bg-paper px-2.5 text-xs text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none"
                />
              </div>

              {/* Surgical Clearing Breakdown */}
              <div className="space-y-1.5 border-t border-rule pt-3 font-mono text-[11px] tabular-nums">
                <div className="flex items-center justify-between text-ink-2">
                  <span>
                    {instrument === "Milestone" ? "Contracts" : "Notional Units"}
                  </span>
                  <span className="text-ink">
                    {instrument === "Milestone"
                      ? `${contractsCount} @ ${activeCents}¢`
                      : `${(stake / selectedIssuer.spotPrice).toFixed(2)} ${selectedIssuer.ticker}`}
                  </span>
                </div>
                <div className="flex items-center justify-between text-ink-2">
                  <span>Est. Settlement</span>
                  <span className="font-medium text-ink">${estPayout}.00</span>
                </div>
                <div className="flex items-center justify-between text-ink-2">
                  <span>Implied Net Upside</span>
                  <span className="font-medium text-ok">
                    +${netUpside}.00 (+{upsidePct}%)
                  </span>
                </div>
              </div>

              {/* Authoritative Monochrome Primary Button */}
              <button
                type="button"
                onClick={handleTradeClick}
                className="flex h-10 w-full items-center justify-center rounded-md bg-ink px-4 text-[13px] font-medium text-paper transition-opacity hover:opacity-90 cursor-pointer"
              >
                {instrument === "Milestone"
                  ? `Back ${selectedIssuer.name.split(" ")[0]} · ${side === "YES" ? "Yes" : "No"} @ ${activeCents}¢ ($${stake})`
                  : `Buy $${stake} ${selectedIssuer.ticker} Trajectory`}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Session Positions Ledger */}
        {positions.length > 0 ? (
          <div className="border-t border-rule pt-4">
            <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
              <span>Your Session Fills ({positions.length})</span>
              {lockedEmail ? (
                <span className="text-ok">Locked · {referralCode}</span>
              ) : (
                <span>Unclaimed</span>
              )}
            </div>
            <ul className="mt-2 divide-y divide-rule rounded-md border border-rule bg-paper font-mono text-[11px] tabular-nums">
              {positions.slice(0, 4).map((pos) => (
                <li
                  key={pos.id}
                  className="flex items-center justify-between px-3 py-2"
                >
                  <span className="font-medium text-ink">
                    {pos.ticker}{" "}
                    <span className="font-normal text-ink-3">
                      {pos.side} @ {pos.entryPriceDisplay}
                    </span>
                  </span>
                  <span className="text-ok">
                    ${pos.stakeCredits} → ${pos.payoutPotential}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {/* Bottom Legal Footnote */}
      <div className="mt-auto border-t border-rule bg-paper px-5 py-2.5 font-mono text-[10px] text-ink-3">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="size-3.5 text-ok" strokeWidth={1.75} />
          Exhibition Demo Credits · Non-binding · Hard ≤25% Covenant Cap
        </span>
      </div>
    </aside>
  )
}
