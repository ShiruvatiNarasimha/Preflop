import { NextResponse } from "next/server"
import { getGenesisRegistry } from "@/lib/genesis/registry"

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      milestoneId?: string
      side?: "Yes" | "No"
      contracts?: number
      idempotencyKey?: string
    }

    if (!body.milestoneId || !body.side || !body.contracts || !body.idempotencyKey) {
      return NextResponse.json(
        {
          error:
            "milestoneId, side ('Yes'|'No'), contracts, and idempotencyKey are required.",
        },
        { status: 400 }
      )
    }

    const reg = getGenesisRegistry()
    const result = reg.simulateOrder({
      milestoneId: body.milestoneId,
      side: body.side,
      contracts: Number(body.contracts),
      idempotencyKey: body.idempotencyKey,
    })

    if (!result.ok) {
      return NextResponse.json(result, { status: 400 })
    }

    return NextResponse.json(result, {
      status: result.idempotentReplay ? 200 : 201,
    })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Order simulation failed." },
      { status: 400 }
    )
  }
}
