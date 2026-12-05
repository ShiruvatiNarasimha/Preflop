import { NextResponse } from "next/server"
import { getGenesisRegistry } from "@/lib/genesis/registry"

export async function GET() {
  const reg = getGenesisRegistry()
  return NextResponse.json({
    markets: reg.listMarkets(),
    ledger: reg.getLedger(),
    balanceUsd: reg.getBalance(),
    backtest: reg.getBacktest(),
    scaleDownEnvConfigured: Boolean(process.env.SCALEDOWN_API_KEY),
  })
}
