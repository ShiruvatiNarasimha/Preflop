"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import {
  Maximize2,
  Plus,
  Radio,
  RotateCcw,
} from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { AppShell } from "@/components/preflop/app-shell"
import {
  Dot,
  PageHeader,
  StatCell,
} from "@/components/preflop/primitives"
import { BoothJumbotron } from "./booth-jumbotron"
import { FloorDeskMatrix } from "./floor-desk-matrix"
import { GrowthTelemetryPanel } from "./growth-telemetry-drawer"
import { PasserbyPhone } from "./passerby-phone"
import { useBoothLive } from "./use-booth-live"
import { WalkUpIpoModal } from "./walkup-ipo-modal"

type BoothSurfaceTab = "floor" | "board" | "memo"

export function BoothExperience() {
  const searchParams = useSearchParams()
  const initialView = searchParams.get("view")
  const initialSlug = searchParams.get("issuer") ?? undefined

  const [tab, setTab] = React.useState<BoothSurfaceTab>(() =>
    initialView === "jumbotron" || initialView === "board"
      ? "board"
      : initialView === "playbook" || initialView === "memo"
        ? "memo"
        : "floor"
  )
  const [fullViewportTv, setFullViewportTv] = React.useState<boolean>(
    initialView === "tv"
  )
  const [ipoOpen, setIpoOpen] = React.useState(false)
  const [armedSide, setArmedSide] = React.useState<"YES" | "NO" | undefined>(
    undefined
  )

  const {
    state,
    origin,
    selectedIssuer,
    setSelectedSlug,
    passerby,
    flashMap,
    liveBanner,
    crowdSimActive,
    setCrowdSimActive,
    executePasserbyTrade,
    registerWalkUpIpo,
    lockWaitlistPosition,
    recordReceiptShare,
    resetBoothSession,
    topUpDemoCredits,
  } = useBoothLive(initialSlug)

  const handleArmSide = React.useCallback(
    (slug: string, side: "YES" | "NO") => {
      setSelectedSlug(slug)
      setArmedSide(side)
    },
    [setSelectedSlug]
  )

  // Dedicated zero-chrome 55-inch HDMI physical display mode
  if (fullViewportTv) {
    return (
      <div className="min-h-screen bg-[#12110e]">
        <BoothJumbotron
          state={state}
          origin={origin}
          selectedIssuer={selectedIssuer}
          onSelectIssuer={setSelectedSlug}
          flashMap={flashMap}
          liveBanner={liveBanner}
          isFullscreen
          onToggleFullscreen={() => setFullViewportTv(false)}
          onOpenIpoKiosk={() => setIpoOpen(true)}
          crowdSimActive={crowdSimActive}
          onToggleCrowdSim={() => setCrowdSimActive((v) => !v)}
        />
        <WalkUpIpoModal
          open={ipoOpen}
          onOpenChange={setIpoOpen}
          origin={origin}
          onSubmitIpo={registerWalkUpIpo}
        />
      </div>
    )
  }

  const m = state.metrics
  const scanRate = (
    (m.qrScans / Math.max(1, m.footTrafficImpressions)) *
    100
  ).toFixed(1)
  const activationRate = (
    (m.activeTraders / Math.max(1, m.qrScans)) *
    100
  ).toFixed(1)
  const viralK = (
    1 +
    (m.socialReceiptShares / Math.max(1, m.waitlistSignups)) * 0.58
  ).toFixed(2)
  const blendedCac = (4500 / Math.max(1, m.waitlistSignups)).toFixed(2)

  return (
    <AppShell>
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Single Editorial Header + 6-Cell Hairline Telemetry Strip */}
        <div className="border-b border-rule px-4 pt-6 pb-5 sm:px-6 lg:px-8">
          <PageHeader
            eyebrow={
              <span className="inline-flex items-center gap-2">
                <Dot tone="ok" live />
                <span>
                  Floor 01 · Broadway &amp; Prince, SoHo NYC · $1,000 Free QR
                  Grant
                </span>
              </span>
            }
            title="SoHo Live People Exchange"
            description="Consenting NYC founders, musicians, and builders list a verifiable 60-day milestone; passersby scan a lanyard QR to back conviction and lock Founding Backer status."
            actions={
              <>
                <button
                  type="button"
                  onClick={() => setIpoOpen(true)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-signal/40 bg-signal-soft px-3 text-[13px] font-medium text-signal transition-colors hover:bg-signal hover:text-paper cursor-pointer"
                >
                  <Plus className="size-3.5" strokeWidth={1.75} />
                  Walk-Up Listing (45s)
                </button>

                <button
                  type="button"
                  onClick={() => setCrowdSimActive((v) => !v)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-[13px] transition-colors cursor-pointer",
                    crowdSimActive
                      ? "border-ok/45 bg-ok/10 font-medium text-ok"
                      : "border-rule-strong bg-paper-raised text-ink-2 hover:border-ink-3 hover:text-ink"
                  )}
                >
                  <Radio className="size-3.5" strokeWidth={1.75} />
                  {crowdSimActive ? "Auto-Flow: Active" : "Simulate Crowd"}
                </button>

                <button
                  type="button"
                  onClick={() => setFullViewportTv(true)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-ink px-3.5 text-[13px] font-medium text-paper transition-opacity hover:opacity-90 cursor-pointer"
                >
                  <Maximize2 className="size-3.5" strokeWidth={1.75} />
                  55&Prime; Street Display
                </button>

                <button
                  type="button"
                  onClick={resetBoothSession}
                  title="Reset floor state & $1,000 passerby grant"
                  className="inline-flex size-8 items-center justify-center rounded-md border border-rule bg-paper-raised text-ink-3 transition-colors hover:border-rule-strong hover:text-ink cursor-pointer"
                >
                  <RotateCcw className="size-3.5" strokeWidth={1.75} />
                </button>
              </>
            }
          />

          {/* Exact Cityverse 1px Hairline KPI Grid */}
          <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-rule bg-rule sm:grid-cols-3 lg:grid-cols-6">
            <StatCell
              label="Sidewalk QR Scans"
              value={m.qrScans.toLocaleString()}
              note={`${scanRate}% walk-by scan rate`}
            />
            <StatCell
              label="Active Floor Traders"
              value={m.activeTraders.toLocaleString()}
              note={`${activationRate}% scan → order`}
            />
            <StatCell
              label="Waitlist Signups"
              value={`${m.waitlistSignups} / 100`}
              note="Day-14 validation cleared"
              tone="ok"
            />
            <StatCell
              label="Viral Receipt Shares"
              value={m.socialReceiptShares.toLocaleString()}
              note={`${viralK}× referral loop`}
              tone="signal"
            />
            <StatCell
              label="Exhibition Volume"
              value={`$${(m.totalDemoVolume / 1000).toFixed(1)}K`}
              note="Non-securities play credits"
            />
            <StatCell
              label="Blended Trial CAC"
              value={`$${blendedCac}`}
              note="On $4,500 14-day budget"
              tone="ok"
            />
          </div>
        </div>

        {/* Clean 3-Surface Editorial Navigation Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule bg-paper-raised px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: "floor", label: "01 · Live Floor & QR Order Desk" },
                { id: "board", label: "02 · 55″ Sidewalk Broadcast Board" },
                { id: "memo", label: "03 · Founder GTM Memo ($4.5K / 14d)" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "h-7 rounded-md px-3 text-xs transition-colors cursor-pointer",
                  tab === item.id
                    ? "bg-ink font-medium text-paper"
                    : "text-ink-2 hover:bg-paper-sunken hover:text-ink"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <span className="hidden font-mono text-[10.5px] text-ink-3 md:inline">
            Cross-tab &amp; mobile QR sync active · Non-binding exhibition
            waivers verified
          </span>
        </div>

        {/* Active Surface Body */}
        {tab === "floor" ? (
          <div className="grid min-h-0 flex-1 grid-cols-1 items-start xl:grid-cols-[minmax(0,1fr)_400px]">
            <div className="min-w-0 border-r border-rule">
              <FloorDeskMatrix
                state={state}
                selectedIssuer={selectedIssuer}
                onSelectIssuer={setSelectedSlug}
                onArmSide={handleArmSide}
                flashMap={flashMap}
              />
            </div>
            <div className="min-w-0 border-b border-rule bg-paper-raised xl:sticky xl:top-0">
              <PasserbyPhone
                issuers={state.issuers}
                selectedIssuer={selectedIssuer}
                onSelectIssuer={setSelectedSlug}
                armedSide={armedSide}
                creditsBalance={passerby.creditsBalance}
                positions={passerby.positions}
                lockedEmail={passerby.lockedEmail}
                referralCode={passerby.referralCode}
                backerNumber={passerby.backerNumber}
                origin={origin}
                onExecuteTrade={executePasserbyTrade}
                onLockWaitlist={lockWaitlistPosition}
                onShareReceipt={recordReceiptShare}
                onTopUpCredits={topUpDemoCredits}
              />
            </div>
          </div>
        ) : tab === "board" ? (
          <div className="p-4 sm:p-6 lg:p-8">
            <BoothJumbotron
              state={state}
              origin={origin}
              selectedIssuer={selectedIssuer}
              onSelectIssuer={setSelectedSlug}
              flashMap={flashMap}
              liveBanner={liveBanner}
              onToggleFullscreen={() => setFullViewportTv(true)}
              onOpenIpoKiosk={() => setIpoOpen(true)}
              crowdSimActive={crowdSimActive}
              onToggleCrowdSim={() => setCrowdSimActive((v) => !v)}
            />
          </div>
        ) : (
          <GrowthTelemetryPanel state={state} />
        )}
      </div>

      <WalkUpIpoModal
        open={ipoOpen}
        onOpenChange={setIpoOpen}
        origin={origin}
        onSubmitIpo={registerWalkUpIpo}
      />
    </AppShell>
  )
}
