import { NextResponse } from "next/server"
import { getGenesisRegistry } from "@/lib/genesis/registry"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const reg = getGenesisRegistry()
  const record = reg.getMarket(id)
  if (!record) {
    return NextResponse.json({ error: "Milestone not found." }, { status: 404 })
  }
  return NextResponse.json({
    milestoneId: id,
    snapshots: record.snapshots,
  })
}
