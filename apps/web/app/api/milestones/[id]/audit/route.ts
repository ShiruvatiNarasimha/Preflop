import { NextResponse } from "next/server"
import { getGenesisRegistry } from "@/lib/genesis/registry"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const reg = getGenesisRegistry()
  const bundle = reg.buildAuditBundle(id)
  if (!bundle) {
    return NextResponse.json({ error: "Milestone not found." }, { status: 404 })
  }
  return NextResponse.json(bundle)
}
