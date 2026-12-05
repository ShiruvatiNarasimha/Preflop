import { NextResponse } from "next/server"
import { getGenesisRegistry } from "@/lib/genesis/registry"
import type { MarketCategory } from "@/lib/genesis/types"

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      question?: string
      subjectName?: string
      category?: MarketCategory
      scaleDownApiKey?: string
      initialEvidenceLabel?: string
      initialNormalizedValue?: number
    }

    if (!body.question || !body.question.trim()) {
      return NextResponse.json(
        { error: "Milestone question is required." },
        { status: 400 }
      )
    }

    const reg = getGenesisRegistry()
    const result = await reg.parseAndCreateMilestone({
      question: body.question,
      subjectName: body.subjectName,
      category: body.category,
      scaleDownApiKey: body.scaleDownApiKey,
      initialEvidenceLabel: body.initialEvidenceLabel,
      initialNormalizedValue: body.initialNormalizedValue,
    })

    return NextResponse.json(result, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to parse milestone." },
      { status: 400 }
    )
  }
}
