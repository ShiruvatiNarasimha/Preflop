import { NextResponse } from "next/server"
import { getGenesisRegistry } from "@/lib/genesis/registry"
import type { SourceType } from "@/lib/genesis/types"

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const body = (await req.json()) as {
      observedAt?: string
      sourceUrl?: string
      sourceType?: SourceType
      featureKey?: string
      label?: string
      rawValue?: unknown
      normalizedValue?: number
      confidence?: number
      sourceIndependence?: number
      triggerReason?: string
    }

    if (!body.label || !body.label.trim()) {
      return NextResponse.json(
        { error: "Evidence label is required." },
        { status: 400 }
      )
    }

    const reg = getGenesisRegistry()
    const result = reg.addEvidenceAndRecompute(id, {
      observedAt: body.observedAt || "2027-02-10",
      sourceUrl: body.sourceUrl,
      sourceType: body.sourceType || "official",
      featureKey: body.featureKey || "custom_evidence_signal",
      label: body.label.trim(),
      rawValue: body.rawValue ?? { note: body.label.trim() },
      normalizedValue:
        typeof body.normalizedValue === "number" ? body.normalizedValue : 0.75,
      confidence: typeof body.confidence === "number" ? body.confidence : 0.9,
      sourceIndependence:
        typeof body.sourceIndependence === "number"
          ? body.sourceIndependence
          : 0.9,
      triggerReason: body.triggerReason,
    })

    if (!result) {
      return NextResponse.json({ error: "Milestone not found." }, { status: 404 })
    }

    return NextResponse.json(result, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to ingest evidence." },
      { status: 400 }
    )
  }
}
