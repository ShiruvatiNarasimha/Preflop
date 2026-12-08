import * as React from "react"
import type { Metadata } from "next"
import { BoothExperience } from "@/components/preflop/booth/booth-experience"

export const metadata: Metadata = {
  title: "SoHo Live People Exchange | Preflop Floor 01",
  description:
    "Preflop SoHo Street Exchange terminal: live walk-up milestone desk, scannable QR order ticket, perforated conviction certificates, and 55-inch architectural sidewalk display.",
}

export default function BoothPage() {
  return (
    <React.Suspense
      fallback={
        <div className="cityverse-shell flex min-h-screen items-center justify-center bg-paper font-mono text-xs text-ink-3">
          <span className="shimmer-text">Loading Floor 01 terminal…</span>
        </div>
      }
    >
      <BoothExperience />
    </React.Suspense>
  )
}
