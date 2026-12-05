import { NextResponse } from "next/server"
import { getGenesisRegistry } from "@/lib/genesis/registry"

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  let body: { referenceDate?: string; triggerReason?: string } = {}
  try {
    body = (await req.json()) as {
      referenceDate?: string
      triggerReason?: string
    }
  } catch {
    // Optional body
  }

  const reg = getGenesisRegistry()
  const result = reg.recomputeSnapshot(id, body)
  if (!result) {
    return NextResponse.json({ error: "Milestone not found." }, { status: 404 })
  }

  return NextResponse.json(result, { status: 201 })
}
