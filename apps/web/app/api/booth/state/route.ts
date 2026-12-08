import { NextResponse } from "next/server"
import {
  applyBoothTrade,
  applyReceiptShare,
  applyWaitlistSignup,
  applyWalkUpIpo,
  createInitialBoothState,
  getServerBoothState,
  setServerBoothState,
} from "@/lib/booth/booth-engine"
import type {
  CreateWalkUpIpoInput,
  ExecuteBoothTradeInput,
  SubmitBoothWaitlistInput,
} from "@/lib/booth/booth-types"

export const dynamic = "force-dynamic"

export async function GET() {
  return NextResponse.json(getServerBoothState(), {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  })
}

type BoothActionPayload =
  | { action: "trade"; payload: ExecuteBoothTradeInput }
  | { action: "ipo"; payload: CreateWalkUpIpoInput }
  | { action: "waitlist"; payload: SubmitBoothWaitlistInput }
  | { action: "share" }
  | { action: "reset" }

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as BoothActionPayload
    const current = getServerBoothState()

    if (body.action === "trade") {
      const { next, trade } = applyBoothTrade(current, body.payload)
      setServerBoothState(next)
      return NextResponse.json({ state: next, trade }, { status: 201 })
    }

    if (body.action === "ipo") {
      const { next, issuer } = applyWalkUpIpo(current, body.payload)
      setServerBoothState(next)
      return NextResponse.json({ state: next, issuer }, { status: 201 })
    }

    if (body.action === "waitlist") {
      const { next, signup } = applyWaitlistSignup(current, body.payload)
      setServerBoothState(next)
      return NextResponse.json({ state: next, signup }, { status: 201 })
    }

    if (body.action === "share") {
      const next = applyReceiptShare(current)
      setServerBoothState(next)
      return NextResponse.json({ state: next }, { status: 200 })
    }

    if (body.action === "reset") {
      const fresh = setServerBoothState(createInitialBoothState())
      return NextResponse.json({ state: fresh }, { status: 200 })
    }

    return NextResponse.json(
      { error: "Unsupported booth action." },
      { status: 400 }
    )
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to process booth action.",
      },
      { status: 400 }
    )
  }
}
