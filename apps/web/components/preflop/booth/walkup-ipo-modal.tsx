"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowUpRight,
  CheckCircle2,
  QrCode,
  ShieldCheck,
} from "lucide-react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { PreflopWordmark } from "@/components/preflop/brand-marks"
import type {
  BoothCategory,
  BoothIssuer,
  CreateWalkUpIpoInput,
} from "@/lib/booth/booth-types"
import { BoothQrCode } from "./booth-qr"

interface WalkUpIpoModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  origin: string
  onSubmitIpo: (input: CreateWalkUpIpoInput) => Promise<BoothIssuer>
}

const CATEGORIES: BoothCategory[] = [
  "Founder",
  "Creator",
  "Builder",
  "Athlete",
  "Culinary",
  "Filmmaker",
]

const QUICK_TEMPLATES: {
  label: string
  data: CreateWalkUpIpoInput
}[] = [
  {
    label: "Sample · AI Legal Founder",
    data: {
      name: "Nadia Okafor",
      ticker: "NDIA",
      category: "Founder",
      neighborhood: "Nolita · NYC",
      roleLine: "Solo AI Contract Builder · Ex-Palantir",
      milestoneTitle: "Close 25 paying law-firm seats ($10K MRR) within 60 days",
      verificationSource: "Stripe verified public revenue ledger",
      initialYesCents: 64,
      incomeCapPct: 10,
    },
  },
  {
    label: "Sample · Standup Comedian",
    data: {
      name: "Leo Santoro",
      ticker: "LEOS",
      category: "Creator",
      neighborhood: "MacDougal St",
      roleLine: "Village Club Regular · Independent Special",
      milestoneTitle: "Sell out 300-seat Gramercy Theatre taping within 75 days",
      verificationSource: "Venue box-office sold-out manifest",
      initialYesCents: 57,
      incomeCapPct: 8,
    },
  },
]

export function WalkUpIpoModal({
  open,
  onOpenChange,
  origin,
  onSubmitIpo,
}: WalkUpIpoModalProps) {
  const [name, setName] = React.useState("")
  const [ticker, setTicker] = React.useState("")
  const [category, setCategory] = React.useState<BoothCategory>("Founder")
  const [neighborhood, setNeighborhood] = React.useState("SoHo · NYC")
  const [roleLine, setRoleLine] = React.useState("")
  const [milestoneTitle, setMilestoneTitle] = React.useState("")
  const [verificationSource, setVerificationSource] = React.useState(
    "Verified public platform URL or revenue ledger"
  )
  const [initialYesCents, setInitialYesCents] = React.useState(62)
  const [incomeCapPct, setIncomeCapPct] = React.useState(10)

  const [consentVoluntary, setConsentVoluntary] = React.useState(true)
  const [consentPlayMoney, setConsentPlayMoney] = React.useState(true)
  const [mintedIssuer, setMintedIssuer] = React.useState<BoothIssuer | null>(
    null
  )

  React.useEffect(() => {
    if (!open) {
      setMintedIssuer(null)
    }
  }, [open])

  const applyTemplate = (tpl: CreateWalkUpIpoInput) => {
    setName(tpl.name)
    setTicker(tpl.ticker || "")
    setCategory(tpl.category)
    setNeighborhood(tpl.neighborhood)
    setRoleLine(tpl.roleLine)
    setMilestoneTitle(tpl.milestoneTitle)
    setVerificationSource(tpl.verificationSource)
    setInitialYesCents(tpl.initialYesCents)
    setIncomeCapPct(tpl.incomeCapPct)
  }

  const handleRingBell = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !milestoneTitle.trim()) {
      toast.error("Please enter volunteer name and milestone.")
      return
    }
    if (!consentVoluntary || !consentPlayMoney) {
      toast.error(
        "Both exhibition consent and play-credit safe-harbor checkboxes are required."
      )
      return
    }

    const minted = await onSubmitIpo({
      name: name.trim(),
      ticker: ticker.trim() || undefined,
      category,
      neighborhood: neighborhood.trim() || "SoHo · NYC",
      roleLine: roleLine.trim() || `${category} · SoHo Walk-Up`,
      milestoneTitle: milestoneTitle.trim(),
      verificationSource:
        verificationSource.trim() || "Public verification oracle",
      initialYesCents,
      incomeCapPct,
    })

    setMintedIssuer(minted)
    toast.success(
      `Listed ${minted.name} (${minted.ticker}) on Floor 01 @ ${minted.yesCents}¢`
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[560px] sm:max-w-[560px] overflow-hidden border-rule-strong bg-paper p-0 text-ink">
        {mintedIssuer ? (
          <div className="space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pr-8">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-medium tracking-[0.06em] text-ok uppercase">
                <CheckCircle2 className="size-3.5" />
                Listed Live on Floor 01
              </span>
              <span className="font-mono text-[11px] text-ink-3">
                {mintedIssuer.waiverSignedAt}
              </span>
            </div>

            <div>
              <DialogTitle className="font-serif text-2xl text-ink">
                {mintedIssuer.name}{" "}
                <span className="font-mono text-sm text-ink-3">
                  {mintedIssuer.ticker}
                </span>
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs leading-relaxed text-ink-2">
                Wearable street lanyard generated. Passersby scan this QR badge
                to back the milestone with $1,000 exhibition credits.
              </DialogDescription>
            </div>

            {/* Physical Archival Wearable Lanyard Card */}
            <div className="mx-auto max-w-[330px] rounded-lg border border-rule-strong bg-paper-raised p-4 shadow-xs">
              {/* Die-cut lanyard slot */}
              <div className="mx-auto mb-3 h-2 w-12 rounded-full border border-rule-strong bg-paper-sunken" />

              <div className="flex items-center justify-between border-b border-rule pb-2.5">
                <PreflopWordmark className="h-3.5 text-ink" />
                <span className="font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                  ISSUER PASS
                </span>
              </div>

              <div className="mt-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] text-ink-3 uppercase">
                    {mintedIssuer.category} · {mintedIssuer.neighborhood}
                  </p>
                  <p className="mt-0.5 font-serif text-lg leading-tight text-ink">
                    {mintedIssuer.name}
                  </p>
                  <p className="mt-1 font-mono text-xs font-semibold text-ok">
                    {mintedIssuer.ticker} · {mintedIssuer.yesCents}¢ YES
                  </p>
                </div>
                <div className="shrink-0 rounded border border-rule bg-white p-1.5">
                  <BoothQrCode
                    value={`${origin}/booth/scan/${mintedIssuer.slug}`}
                    size={76}
                  />
                </div>
              </div>

              <p className="mt-3 border-t border-dashed border-rule-strong pt-2.5 text-xs leading-snug text-ink-2">
                &ldquo;{mintedIssuer.milestoneTitle}&rdquo;
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-rule pt-4">
              <Link
                href={`/booth/scan/${mintedIssuer.slug}`}
                target="_blank"
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-rule-strong bg-paper-raised px-3 text-xs font-medium text-ink hover:bg-paper-sunken"
              >
                <QrCode className="size-3.5" />
                Open Mobile Scan Link
                <ArrowUpRight className="size-3" />
              </Link>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="inline-flex h-8 items-center justify-center rounded-md bg-ink px-4 text-xs font-medium text-paper hover:opacity-90 cursor-pointer"
              >
                Return to Floor
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleRingBell} className="max-h-[88vh] overflow-y-auto">
            <div className="border-b border-rule bg-paper-raised px-6 py-4 pr-11">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                  SoHo Kiosk · 45s Walk-Up Listing
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {QUICK_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => applyTemplate(tpl.data)}
                      className="rounded border border-rule bg-paper px-2 py-0.5 font-mono text-[10px] text-ink-2 transition-colors hover:border-rule-strong hover:text-ink cursor-pointer"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>
              <DialogTitle className="mt-1.5 font-serif text-xl text-ink">
                List a Walk-Up Milestone on Floor 01
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-ink-2">
                Consenting NYC locals register one verifiable 45–90 day
                milestone, sign the exhibition safe-harbor waiver, and mint a
                scannable ticker onto the sidewalk board.
              </DialogDescription>
            </div>

            <div className="space-y-3.5 p-6 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_128px]">
                <div>
                  <label
                    htmlFor="ipo-full-name"
                    className="block font-mono text-[10px] tracking-[0.07em] text-ink-3 uppercase"
                  >
                    Full Name *
                  </label>
                  <input
                    id="ipo-full-name"
                    name="fullName"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Nadia Okafor"
                    className="mt-1 h-8 w-full rounded border border-rule-strong bg-paper-raised px-2.5 text-xs text-ink focus:border-ink focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ipo-ticker"
                    className="block font-mono text-[10px] tracking-[0.07em] text-ink-3 uppercase"
                  >
                    Ticker
                  </label>
                  <input
                    id="ipo-ticker"
                    name="ticker"
                    type="text"
                    maxLength={5}
                    value={ticker}
                    onChange={(e) => setTicker(e.target.value.toUpperCase())}
                    placeholder="AUTO"
                    className="mt-1 h-8 w-full rounded border border-rule-strong bg-paper-raised px-2.5 font-mono text-xs uppercase text-ink focus:border-ink focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[140px_minmax(0,1fr)]">
                <div>
                  <label
                    htmlFor="ipo-category"
                    className="block font-mono text-[10px] tracking-[0.07em] text-ink-3 uppercase"
                  >
                    Category
                  </label>
                  <select
                    id="ipo-category"
                    name="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as BoothCategory)}
                    className="mt-1 h-8 w-full rounded border border-rule-strong bg-paper-raised px-2.5 text-xs text-ink focus:border-ink focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="ipo-credential"
                    className="block font-mono text-[10px] tracking-[0.07em] text-ink-3 uppercase"
                  >
                    Credential
                  </label>
                  <input
                    id="ipo-credential"
                    name="credential"
                    type="text"
                    value={roleLine}
                    onChange={(e) => setRoleLine(e.target.value)}
                    placeholder="e.g. Solo AI Builder · Ex-Palantir"
                    className="mt-1 h-8 w-full rounded border border-rule-strong bg-paper-raised px-2.5 text-xs text-ink focus:border-ink focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="ipo-milestone"
                  className="block font-mono text-[10px] tracking-[0.07em] text-ink-3 uppercase"
                >
                  Verifiable 45–90 Day Milestone *
                </label>
                <input
                  id="ipo-milestone"
                  name="milestoneTitle"
                  type="text"
                  required
                  value={milestoneTitle}
                  onChange={(e) => setMilestoneTitle(e.target.value)}
                  placeholder="e.g. Reach $10K MRR on public Stripe feed within 60 days"
                  className="mt-1 h-8 w-full rounded border border-rule-strong bg-paper-raised px-2.5 text-xs text-ink focus:border-ink focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded border border-rule bg-paper-raised p-2.5">
                  <label
                    htmlFor="ipo-genesis-quote"
                    className="flex items-center justify-between font-mono text-[10.5px] tabular-nums"
                  >
                    <span className="text-ink-3">GENESIS QUOTE</span>
                    <strong className="text-ok">{initialYesCents}¢ YES</strong>
                  </label>
                  <input
                    id="ipo-genesis-quote"
                    name="initialYesCents"
                    type="range"
                    min={25}
                    max={82}
                    value={initialYesCents}
                    onChange={(e) => setInitialYesCents(Number(e.target.value))}
                    className="mt-1.5 w-full accent-[#151412]"
                  />
                </div>

                <div className="rounded border border-rule bg-paper-raised p-2.5">
                  <label
                    htmlFor="ipo-covenant-cap"
                    className="flex items-center justify-between font-mono text-[10.5px] tabular-nums"
                  >
                    <span className="text-ink-3">COVENANT CAP</span>
                    <strong className="text-ink">≤{incomeCapPct}% TEB</strong>
                  </label>
                  <input
                    id="ipo-covenant-cap"
                    name="incomeCapPct"
                    type="range"
                    min={3}
                    max={25}
                    value={incomeCapPct}
                    onChange={(e) => setIncomeCapPct(Number(e.target.value))}
                    className="mt-1.5 w-full accent-[#151412]"
                  />
                </div>
              </div>

              {/* Digital Consent & Regulatory Safe-Harbor Waiver */}
              <div className="space-y-2 rounded-md border border-rule-strong bg-paper-raised p-3.5">
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-medium tracking-[0.06em] text-ok uppercase">
                  <ShieldCheck className="size-3.5" />
                  Consent &amp; Non-Securities Safe-Harbor Disclosure
                </div>

                <label className="flex items-start gap-2 text-[11.5px] leading-snug text-ink-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentVoluntary}
                    onChange={(e) => setConsentVoluntary(e.target.checked)}
                    className="mt-0.5 rounded accent-[#151412]"
                  />
                  <span>
                    I voluntarily consent to display my name, milestone, and QR
                    pass on the Preflop street display and retain 1-click
                    delisting rights at all times.
                  </span>
                </label>

                <label className="flex items-start gap-2 text-[11.5px] leading-snug text-ink-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentPlayMoney}
                    onChange={(e) => setConsentPlayMoney(e.target.checked)}
                    className="mt-0.5 rounded accent-[#151412]"
                  />
                  <span>
                    I acknowledge all booth activity uses{" "}
                    <strong className="font-medium text-ink">
                      non-redeemable exhibition credits
                    </strong>{" "}
                    — zero real funds, equity, ISAs, or securities change hands.
                  </span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-rule pt-3">
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="h-8 rounded-md border border-rule-strong bg-paper-raised px-3 text-xs font-medium text-ink-2 hover:text-ink cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex h-8 items-center justify-center rounded-md bg-ink px-4 text-xs font-medium text-paper transition-opacity hover:opacity-90 cursor-pointer"
                >
                  List on Floor &amp; Mint QR Pass
                </button>
              </div>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
