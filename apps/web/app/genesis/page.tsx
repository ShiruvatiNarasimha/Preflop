import type { Metadata } from "next"
import { AppShell } from "@/components/preflop/app-shell"
import { GenesisView } from "@/components/preflop/genesis-view"
import { getGenesisRegistry } from "@/lib/genesis/registry"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Milestone Genesis Engine | Preflop",
  description:
    "Auditable cold-start pricing, uncertainty-driven market-maker quoting, staleness detection, and idempotent ledger engine for person-specific binary career milestones.",
}

export default function GenesisPage() {
  const reg = getGenesisRegistry()

  return (
    <AppShell>
      <GenesisView
        initialMarkets={reg.listMarkets()}
        initialLedger={reg.getLedger()}
        initialBalanceUsd={reg.getBalance()}
        initialBacktest={reg.getBacktest()}
        scaleDownEnvConfigured={Boolean(process.env.SCALEDOWN_API_KEY)}
      />
    </AppShell>
  )
}
