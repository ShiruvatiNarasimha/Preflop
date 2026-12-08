"use client"

import * as React from "react"
import { toast } from "sonner"
import {
  applyBoothTrade,
  applyReceiptShare,
  applyWaitlistSignup,
  applyWalkUpIpo,
  createInitialBoothState,
} from "@/lib/booth/booth-engine"
import type {
  BoothIssuer,
  BoothStateSnapshot,
  BoothTradeEvent,
  BoothWaitlistSignup,
  CreateWalkUpIpoInput,
  ExecuteBoothTradeInput,
  SubmitBoothWaitlistInput,
} from "@/lib/booth/booth-types"

const CHANNEL_NAME = "preflop_booth_live_v1"
const PASSERBY_STORAGE_KEY = "preflop_passerby_wallet_v1"
const INITIAL_DEMO_CREDITS = 1000

export interface PasserbyPosition {
  id: string
  issuerSlug: string
  issuerName: string
  ticker: string
  milestoneTitle: string
  instrument: "Milestone" | "Trajectory"
  side: "YES" | "NO" | "UNITS"
  entryPriceDisplay: string
  stakeCredits: number
  payoutPotential: number
  timestampIso: string
}

interface PasserbySession {
  handle: string
  creditsBalance: number
  positions: PasserbyPosition[]
  lockedEmail: string | null
  referralCode: string | null
  backerNumber: number | null
}

const DEFAULT_PASSERBY: PasserbySession = {
  handle: "",
  creditsBalance: INITIAL_DEMO_CREDITS,
  positions: [],
  lockedEmail: null,
  referralCode: null,
  backerNumber: null,
}

type BroadcastPacket =
  | { type: "STATE_SYNC"; state: BoothStateSnapshot; flashSlug?: string; alertTrade?: BoothTradeEvent; ipoIssuer?: BoothIssuer }

const CROWD_HANDLES = [
  "soho_walker",
  "prince_st_dev",
  "nyu_maya_fan",
  "broadway_jay",
  "crosby_vc",
  "mercer_mia",
  "nolita_ben",
  "wash_sq_leo",
]

export function useBoothLive(initialSelectedSlug?: string) {
  const [state, setState] = React.useState<BoothStateSnapshot>(() =>
    createInitialBoothState()
  )
  const [selectedSlug, setSelectedSlug] = React.useState<string>(
    initialSelectedSlug || "maya-lin"
  )
  const [passerby, setPasserby] =
    React.useState<PasserbySession>(DEFAULT_PASSERBY)
  const [flashMap, setFlashMap] = React.useState<
    Record<string, "up" | "down">
  >({})
  const [liveBanner, setLiveBanner] = React.useState<{
    kind: "trade" | "ipo"
    title: string
    subtitle: string
    accent: string
  } | null>(null)
  const [crowdSimActive, setCrowdSimActive] = React.useState<boolean>(false)
  const [origin, setOrigin] = React.useState<string>("https://preflop.co")

  const channelRef = React.useRef<BroadcastChannel | null>(null)
  const versionRef = React.useRef<number>(1)
  const flashTimersRef = React.useRef<Record<string, ReturnType<typeof setTimeout>>>({})
  const bannerTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  const triggerFlash = React.useCallback(
    (slug: string, direction: "up" | "down" = "up") => {
      if (flashTimersRef.current[slug]) {
        clearTimeout(flashTimersRef.current[slug])
      }
      setFlashMap((prev) => ({ ...prev, [slug]: direction }))
      flashTimersRef.current[slug] = setTimeout(() => {
        setFlashMap((prev) => {
          const copy = { ...prev }
          delete copy[slug]
          return copy
        })
      }, 1500)
    },
    []
  )

  const triggerBanner = React.useCallback(
    (banner: {
      kind: "trade" | "ipo"
      title: string
      subtitle: string
      accent: string
    }) => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current)
      setLiveBanner(banner)
      bannerTimerRef.current = setTimeout(() => {
        setLiveBanner(null)
      }, 4200)
    },
    []
  )

  // Hydrate origin, sessionStorage wallet, BroadcastChannel, and initial server snapshot
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin)
      try {
        const saved = window.sessionStorage.getItem(PASSERBY_STORAGE_KEY)
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<PasserbySession>
          setPasserby((prev) => ({
            ...prev,
            ...parsed,
            positions: Array.isArray(parsed.positions) ? parsed.positions : [],
          }))
        }
      } catch {
        // Ignore storage error
      }
    }

    let active = true
    const pullServer = async () => {
      try {
        const res = await fetch("/api/booth/state", { cache: "no-store" })
        if (!res.ok || !active) return
        const serverState = (await res.json()) as BoothStateSnapshot
        if (serverState.version > versionRef.current) {
          const topFill = serverState.recentTrades[0]
          versionRef.current = serverState.version
          setState(serverState)
          if (topFill) {
            triggerFlash(
              topFill.issuerSlug,
              topFill.deltaCents >= 0 ? "up" : "down"
            )
          }
        }
      } catch {
        // Offline / local fallback works seamlessly
      }
    }

    void pullServer()
    const pollId = setInterval(() => {
      if (document.visibilityState === "visible") {
        void pullServer()
      }
    }, 2200)

    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel(CHANNEL_NAME)
      channelRef.current = ch
      ch.onmessage = (ev: MessageEvent<BroadcastPacket>) => {
        const packet = ev.data
        if (
          packet?.type === "STATE_SYNC" &&
          packet.state.version >= versionRef.current
        ) {
          versionRef.current = packet.state.version
          setState(packet.state)
          if (packet.flashSlug) {
            triggerFlash(
              packet.flashSlug,
              (packet.alertTrade?.deltaCents ?? 1) >= 0 ? "up" : "down"
            )
          }
          if (packet.ipoIssuer) {
            triggerBanner({
              kind: "ipo",
              title: `NEW STREET IPO · ${packet.ipoIssuer.ticker} (${packet.ipoIssuer.name})`,
              subtitle: `Opened @ ${packet.ipoIssuer.yesCents}¢ YES · Waiver verified at SoHo Kiosk`,
              accent: packet.ipoIssuer.accentColor,
            })
          } else if (packet.alertTrade) {
            const t = packet.alertTrade
            triggerBanner({
              kind: "trade",
              title: `${t.traderHandle} backed ${t.ticker} ${t.side} @ ${t.priceDisplay}`,
              subtitle: `$${t.stakeCredits} Demo Credits via ${t.traderSource} · Est. payout $${t.payoutPotential}`,
              accent: t.deltaCents >= 0 ? "#10B981" : "#FF4665",
            })
          }
        }
      }
    }

    return () => {
      active = false
      clearInterval(pollId)
      channelRef.current?.close()
      channelRef.current = null
    }
  }, [triggerBanner, triggerFlash])

  // Persist passerby wallet in sessionStorage
  const updatePasserby = React.useCallback(
    (updater: (prev: PasserbySession) => PasserbySession) => {
      setPasserby((prev) => {
        const next = updater(prev)
        try {
          window.sessionStorage.setItem(
            PASSERBY_STORAGE_KEY,
            JSON.stringify(next)
          )
        } catch {
          // Ignore
        }
        return next
      })
    },
    []
  )

  // Ensure selectedSlug always resolves to an active issuer
  React.useEffect(() => {
    if (
      initialSelectedSlug &&
      state.issuers.some((i) => i.slug === initialSelectedSlug)
    ) {
      setSelectedSlug(initialSelectedSlug)
    }
  }, [initialSelectedSlug, state.issuers])

  const selectedIssuer = React.useMemo(
    () =>
      state.issuers.find((i) => i.slug === selectedSlug) ?? state.issuers[0]!,
    [selectedSlug, state.issuers]
  )

  const broadcastAndSync = React.useCallback(
    (
      nextState: BoothStateSnapshot,
      opts?: {
        flashSlug?: string
        alertTrade?: BoothTradeEvent
        ipoIssuer?: BoothIssuer
      }
    ) => {
      versionRef.current = Math.max(versionRef.current + 1, nextState.version)
      const stamped = { ...nextState, version: versionRef.current }
      setState(stamped)
      channelRef.current?.postMessage({
        type: "STATE_SYNC",
        state: stamped,
        ...opts,
      } satisfies BroadcastPacket)
    },
    []
  )

  const executePasserbyTrade = React.useCallback(
    async (
      input: ExecuteBoothTradeInput & { deductPasserbyWallet?: boolean }
    ): Promise<{ ok: boolean; trade?: BoothTradeEvent }> => {
      const deduct = input.deductPasserbyWallet ?? true
      if (deduct && input.stakeCredits > passerby.creditsBalance) {
        toast.error(
          `Insufficient Demo Credits ($${passerby.creditsBalance} left). Share or claim waitlist bonus for +$500!`
        )
        return { ok: false }
      }

      const effectiveInput: ExecuteBoothTradeInput = {
        ...input,
        traderHandle:
          input.traderHandle ||
          passerby.handle ||
          `Passerby #${state.metrics.waitlistSignups + 1}`,
      }

      // Optimistic 0ms update
      const { next, trade } = applyBoothTrade(state, effectiveInput)
      const targetIssuer =
        next.issuers.find((i) => i.slug === trade.issuerSlug) ??
        next.issuers[0]!

      triggerFlash(trade.issuerSlug, trade.deltaCents >= 0 ? "up" : "down")
      triggerBanner({
        kind: "trade",
        title: `${trade.traderHandle} backed ${trade.ticker} ${trade.side} @ ${trade.priceDisplay}`,
        subtitle: `$${trade.stakeCredits} Demo Credits via ${trade.traderSource} · Potential return $${trade.payoutPotential}`,
        accent: trade.deltaCents >= 0 ? "#10B981" : "#FF4665",
      })

      broadcastAndSync(next, {
        flashSlug: trade.issuerSlug,
        alertTrade: trade,
      })

      if (deduct) {
        const pos: PasserbyPosition = {
          id: trade.id,
          issuerSlug: targetIssuer.slug,
          issuerName: targetIssuer.name,
          ticker: targetIssuer.ticker,
          milestoneTitle: targetIssuer.milestoneTitle,
          instrument: trade.instrument,
          side: trade.side,
          entryPriceDisplay: trade.priceDisplay,
          stakeCredits: trade.stakeCredits,
          payoutPotential: trade.payoutPotential,
          timestampIso: trade.timestampIso,
        }
        updatePasserby((prev) => ({
          ...prev,
          creditsBalance: Math.max(0, prev.creditsBalance - trade.stakeCredits),
          positions: [pos, ...prev.positions],
        }))
      }

      // Persist to server singleton for multi-device QR sync
      try {
        const res = await fetch("/api/booth/state", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "trade", payload: effectiveInput }),
        })
        if (res.ok) {
          const json = (await res.json()) as {
            state: BoothStateSnapshot
            trade: BoothTradeEvent
          }
          if (json.state.version >= versionRef.current) {
            versionRef.current = json.state.version
            setState(json.state)
          }
        }
      } catch {
        // Optimistic state remains intact
      }

      return { ok: true, trade }
    },
    [
      broadcastAndSync,
      passerby.creditsBalance,
      passerby.handle,
      state,
      triggerBanner,
      triggerFlash,
      updatePasserby,
    ]
  )

  const registerWalkUpIpo = React.useCallback(
    async (input: CreateWalkUpIpoInput): Promise<BoothIssuer> => {
      const { next, issuer } = applyWalkUpIpo(state, input)
      setSelectedSlug(issuer.slug)
      triggerFlash(issuer.slug, "up")
      triggerBanner({
        kind: "ipo",
        title: `OPENING BELL · ${issuer.ticker} (${issuer.name}) LISTED LIVE`,
        subtitle: `Genesis @ ${issuer.yesCents}¢ YES · Signed Waiver · QR Badge Active`,
        accent: issuer.accentColor,
      })
      broadcastAndSync(next, { flashSlug: issuer.slug, ipoIssuer: issuer })

      try {
        const res = await fetch("/api/booth/state", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "ipo", payload: input }),
        })
        if (res.ok) {
          const json = (await res.json()) as { state: BoothStateSnapshot }
          if (json.state.version >= versionRef.current) {
            versionRef.current = json.state.version
            setState(json.state)
          }
        }
      } catch {
        // Keep optimistic state
      }

      return issuer
    },
    [broadcastAndSync, state, triggerBanner, triggerFlash]
  )

  const lockWaitlistPosition = React.useCallback(
    async (input: SubmitBoothWaitlistInput): Promise<BoothWaitlistSignup> => {
      const { next, signup } = applyWaitlistSignup(state, input)
      broadcastAndSync(next)

      updatePasserby((prev) => ({
        ...prev,
        handle: input.name.trim() || prev.handle,
        lockedEmail: input.email.trim(),
        referralCode: signup.referralCode,
        backerNumber: next.metrics.waitlistSignups,
        creditsBalance: prev.lockedEmail
          ? prev.creditsBalance
          : prev.creditsBalance + 500,
      }))

      try {
        const res = await fetch("/api/booth/state", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "waitlist", payload: input }),
        })
        if (res.ok) {
          const json = (await res.json()) as { state: BoothStateSnapshot }
          if (json.state.version >= versionRef.current) {
            versionRef.current = json.state.version
            setState(json.state)
          }
        }
      } catch {
        // Keep optimistic state
      }

      return signup
    },
    [broadcastAndSync, state, updatePasserby]
  )

  const recordReceiptShare = React.useCallback(async () => {
    const next = applyReceiptShare(state)
    broadcastAndSync(next)
    try {
      await fetch("/api/booth/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "share" }),
      })
    } catch {
      // Ignore
    }
  }, [broadcastAndSync, state])

  const resetBoothSession = React.useCallback(async () => {
    const fresh = createInitialBoothState()
    const resetVersioned = { ...fresh, version: versionRef.current + 1 }
    broadcastAndSync(resetVersioned)
    setSelectedSlug("maya-lin")
    setLiveBanner(null)
    updatePasserby(() => DEFAULT_PASSERBY)
    try {
      await fetch("/api/booth/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset" }),
      })
    } catch {
      // Ignore
    }
    toast.success("Booth exchange & $1,000 passerby wallet reset.")
  }, [broadcastAndSync, updatePasserby])

  const topUpDemoCredits = React.useCallback(() => {
    updatePasserby((prev) => ({
      ...prev,
      creditsBalance: prev.creditsBalance + 500,
    }))
    toast.success("+$500 Referral Demo Credits added to passerby phone.")
  }, [updatePasserby])

  // Optional Realistic Sidewalk Foot-Traffic Simulator
  React.useEffect(() => {
    if (!crowdSimActive) return
    const id = setInterval(() => {
      const pool = state.issuers
      if (pool.length === 0) return
      const pick = pool[Math.floor(Math.random() * pool.length)]!
      const handle =
        CROWD_HANDLES[Math.floor(Math.random() * CROWD_HANDLES.length)]!
      const isNo = Math.random() < 0.22
      const isTraj = !isNo && Math.random() < 0.28
      const stakes = [100, 150, 200, 250, 350]
      const stake = stakes[Math.floor(Math.random() * stakes.length)]!

      void executePasserbyTrade({
        issuerSlug: pick.slug,
        instrument: isTraj ? "Trajectory" : "Milestone",
        side: isTraj ? "UNITS" : isNo ? "NO" : "YES",
        stakeCredits: stake,
        traderHandle: handle,
        traderSource: "QR Street Scan",
        deductPasserbyWallet: false,
      })
    }, 3400)
    return () => clearInterval(id)
  }, [crowdSimActive, executePasserbyTrade, state.issuers])

  return {
    state,
    origin,
    selectedIssuer,
    selectedSlug,
    setSelectedSlug,
    passerby,
    flashMap,
    liveBanner,
    crowdSimActive,
    setCrowdSimActive,
    executePasserbyTrade,
    registerWalkUpIpo,
    lockWaitlistPosition,
    recordReceiptShare,
    resetBoothSession,
    topUpDemoCredits,
  }
}
