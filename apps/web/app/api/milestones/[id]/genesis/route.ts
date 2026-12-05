import { NextResponse } from "next/server"
import { getGenesisRegistry } from "@/lib/genesis/registry"

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const reg = getGenesisRegistry()
  const record = reg.getMarket(id)
  if (!record) {
    return NextResponse.json({ error: "Milestone not found." }, { status: 404 })
  }
  const latest = record.snapshots.at(-1)
  return NextResponse.json({
    contract: record.contract,
    snapshot: latest,
    spot: record.spot,
  })
}
