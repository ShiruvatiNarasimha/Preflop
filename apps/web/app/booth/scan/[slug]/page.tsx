"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { ArrowLeft, Maximize2 } from "lucide-react"
import { PasserbyPhone } from "@/components/preflop/booth/passerby-phone"
import { useBoothLive } from "@/components/preflop/booth/use-booth-live"

export default function MobileQrScanPage() {
  const params = useParams<{ slug: string }>()
  const slug = typeof params?.slug === "string" ? params.slug : "maya-lin"

  const {
    state,
    origin,
    selectedIssuer,
    setSelectedSlug,
    passerby,
    executePasserbyTrade,
    lockWaitlistPosition,
    recordReceiptShare,
    topUpDemoCredits,
  } = useBoothLive(slug)

  return (
    <div className="cityverse-shell min-h-screen bg-paper text-ink">
      <div className="mx-auto flex max-w-[460px] items-center justify-between border-x border-b border-rule bg-paper-raised px-4 py-2 font-mono text-[10.5px] text-ink-3">
        <Link
          href={`/booth?issuer=${selectedIssuer.slug}`}
          className="inline-flex items-center gap-1 hover:text-ink"
        >
          <ArrowLeft className="size-3" />
          Floor 01 Desk
        </Link>
        <Link
          href="/booth?view=tv"
          className="inline-flex items-center gap-1 text-ok hover:underline"
        >
          <Maximize2 className="size-3" />
          55&Prime; Street Display
        </Link>
      </div>

      <PasserbyPhone
        issuers={state.issuers}
        selectedIssuer={selectedIssuer}
        onSelectIssuer={setSelectedSlug}
        creditsBalance={passerby.creditsBalance}
        positions={passerby.positions}
        lockedEmail={passerby.lockedEmail}
        referralCode={passerby.referralCode}
        backerNumber={passerby.backerNumber}
        origin={origin}
        standaloneMobile
        onExecuteTrade={executePasserbyTrade}
        onLockWaitlist={lockWaitlistPosition}
        onShareReceipt={recordReceiptShare}
        onTopUpCredits={topUpDemoCredits}
      />
    </div>
  )
}
