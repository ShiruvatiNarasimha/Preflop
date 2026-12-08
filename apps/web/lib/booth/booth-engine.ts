import type {
  BoothBackerRank,
  BoothCategory,
  BoothIssuer,
  BoothStateSnapshot,
  BoothTradeEvent,
  BoothWaitlistSignup,
  CreateWalkUpIpoInput,
  ExecuteBoothTradeInput,
  SubmitBoothWaitlistInput,
} from "./booth-types"

export function createInitialBoothState(): BoothStateSnapshot {
  const issuers: BoothIssuer[] = [
    {
      slug: "maya-lin",
      name: "Maya Lin",
      initials: "ML",
      ticker: "$MAYA",
      category: "Founder",
      neighborhood: "SoHo · NYC",
      roleLine: "Ex-Stripe Staff Engineer · Open-Source Voice SQL",
      boothProp: "Desk 01 · Shipping live repo on Prince St",
      bio: "Left Stripe three weeks ago to build an open-source voice-to-SQL engine. Demoing live queries at Desk 01.",
      milestoneId: "maya-60d-seed",
      milestoneTitle: "Reach $15K MRR or close $750K pre-seed within 60 days",
      verificationSource: "Stripe public revenue ledger or SEC Form D",
      closesIn: "58d",
      yesCents: 68,
      openYesCents: 59,
      spotPrice: 48.4,
      openSpotPrice: 43.2,
      convictionScore: 89,
      incomeCapPct: 10,
      volumeCredits: 42850,
      backersCount: 64,
      sparkline: [58, 59, 60, 61, 60, 62, 63, 64, 65, 66, 67, 68],
      accentColor: "#151412",
      waiverSignedAt: "Waiver #NYC-001 · 09:40 EST",
    },
    {
      slug: "devon-brooks",
      name: "Devon Brooks",
      initials: "DB",
      ticker: "$DBRK",
      category: "Creator",
      neighborhood: "Washington Sq",
      roleLine: "Juilliard ’25 Saxophonist · Independent Jazz-House EP",
      boothProp: "Desk 02 · Performing live acoustic set outside",
      bio: "Draws 200-person crowds under Washington Square Arch four nights a week; releasing independent debut single.",
      milestoneId: "devon-45d-spotify",
      milestoneTitle: "Cross 250,000 Spotify streams on debut single in 45 days",
      verificationSource: "Spotify for Artists verified public stream count",
      closesIn: "44d",
      yesCents: 61,
      openYesCents: 47,
      spotPrice: 26.8,
      openSpotPrice: 21.5,
      convictionScore: 84,
      incomeCapPct: 8,
      volumeCredits: 36400,
      backersCount: 79,
      sparkline: [47, 48, 49, 51, 53, 52, 55, 57, 56, 59, 60, 61],
      accentColor: "#151412",
      waiverSignedAt: "Waiver #NYC-002 · 09:45 EST",
    },
    {
      slug: "kieran-patel",
      name: "Kieran Patel",
      initials: "KP",
      ticker: "$KPTL",
      category: "Builder",
      neighborhood: "East Village",
      roleLine: "NYU Tandon Leave · $89 Open-Hardware Braille Reader",
      boothProp: "Desk 03 · Working tactile prototype on table",
      bio: "Engineered an $89 refreshable mechanical braille e-reader in his dorm room; opening first 500-unit batch.",
      milestoneId: "kieran-45d-ship",
      milestoneTitle: "Fund and pre-sell 500 hardware units within 45 days",
      verificationSource: "Kickstarter public campaign fulfillment ledger",
      closesIn: "42d",
      yesCents: 74,
      openYesCents: 67,
      spotPrice: 61.5,
      openSpotPrice: 56.8,
      convictionScore: 91,
      incomeCapPct: 12,
      volumeCredits: 51200,
      backersCount: 83,
      sparkline: [67, 67, 68, 69, 70, 70, 71, 72, 72, 73, 73, 74],
      accentColor: "#151412",
      waiverSignedAt: "Waiver #NYC-003 · 09:50 EST",
    },
    {
      slug: "marcus-vance",
      name: "Marcus Vance",
      initials: "MV",
      ticker: "$MVNC",
      category: "Culinary",
      neighborhood: "Lower East Side",
      roleLine: "Ex-Momofuku Sous Chef · Midnight Ramen Counter",
      boothProp: "Desk 04 · Pouring yuzu dashi tasting cups",
      bio: "Sold out 38 consecutive Friday midnight ramen windows on Orchard St; signing first brick-and-mortar counter.",
      milestoneId: "marcus-60d-lease",
      milestoneTitle: "Sign LES lease and serve 1,000 opening bowls in 60 days",
      verificationSource: "Square public POS bowl counter & NYC lease record",
      closesIn: "56d",
      yesCents: 78,
      openYesCents: 70,
      spotPrice: 54.2,
      openSpotPrice: 49.0,
      convictionScore: 90,
      incomeCapPct: 15,
      volumeCredits: 39100,
      backersCount: 58,
      sparkline: [70, 71, 71, 72, 73, 74, 74, 75, 76, 77, 77, 78],
      accentColor: "#151412",
      waiverSignedAt: "Waiver #NYC-004 · 09:55 EST",
    },
    {
      slug: "elena-rostova",
      name: "Elena Rostova",
      initials: "ER",
      ticker: "$ELNA",
      category: "Athlete",
      neighborhood: "Williamsburg",
      roleLine: "2:46 Marathoner · Founder, Brooklyn Dawn Runners",
      boothProp: "Desk 05 · Pacing splits & 640-member roster",
      bio: "Grew a 6 a.m. Williamsburg track collective from 12 runners to 640 active members; targeting sub-2:43 qualifier.",
      milestoneId: "elena-90d-otq",
      milestoneTitle: "Run official sub-2:43 chip time & sign apparel sponsor",
      verificationSource: "NYRR official chip timing & sponsor announcement",
      closesIn: "75d",
      yesCents: 63,
      openYesCents: 58,
      spotPrice: 37.4,
      openSpotPrice: 34.9,
      convictionScore: 86,
      incomeCapPct: 8,
      volumeCredits: 28900,
      backersCount: 47,
      sparkline: [58, 58, 59, 59, 60, 60, 61, 61, 62, 62, 63, 63],
      accentColor: "#151412",
      waiverSignedAt: "Waiver #NYC-005 · 10:02 EST",
    },
    {
      slug: "zoe-alvarez",
      name: "Zoe Alvarez",
      initials: "ZA",
      ticker: "$ZOEA",
      category: "Filmmaker",
      neighborhood: "Greenwich Village",
      roleLine: "Parsons Senior · Independent Sci-Fi Animator",
      boothProp: "Desk 06 · Screening 90-second short loop",
      bio: "Solo-animated a nine-minute sci-fi short that crossed 410K organic views on X in 48 hours; submitting to festivals.",
      milestoneId: "zoe-90d-option",
      milestoneTitle: "Land official festival selection or studio option in 90d",
      verificationSource: "Tribeca / SXSW official slate or trade announcement",
      closesIn: "84d",
      yesCents: 52,
      openYesCents: 41,
      spotPrice: 31.2,
      openSpotPrice: 26.4,
      convictionScore: 82,
      incomeCapPct: 10,
      volumeCredits: 31750,
      backersCount: 53,
      sparkline: [41, 42, 43, 44, 46, 47, 47, 48, 49, 50, 51, 52],
      accentColor: "#151412",
      waiverSignedAt: "Waiver #NYC-006 · 10:08 EST",
    },
  ]

  const now = Date.now()
  const recentTrades: BoothTradeEvent[] = [
    {
      id: "fill-seed-1",
      timestampIso: new Date(now - 9_000).toISOString(),
      traderHandle: "Passerby #142",
      traderSource: "QR Street Scan",
      issuerSlug: "devon-brooks",
      issuerName: "Devon Brooks",
      ticker: "$DBRK",
      instrument: "Milestone",
      side: "YES",
      priceDisplay: "61¢",
      stakeCredits: 250,
      deltaCents: 2,
      payoutPotential: 410,
    },
    {
      id: "fill-seed-2",
      timestampIso: new Date(now - 24_000).toISOString(),
      traderHandle: "soho_alex",
      traderSource: "QR Street Scan",
      issuerSlug: "maya-lin",
      issuerName: "Maya Lin",
      ticker: "$MAYA",
      instrument: "Milestone",
      side: "YES",
      priceDisplay: "68¢",
      stakeCredits: 500,
      deltaCents: 2,
      payoutPotential: 735,
    },
    {
      id: "fill-seed-3",
      timestampIso: new Date(now - 41_000).toISOString(),
      traderHandle: "nyu_samir",
      traderSource: "Booth Tablet",
      issuerSlug: "kieran-patel",
      issuerName: "Kieran Patel",
      ticker: "$KPTL",
      instrument: "Trajectory",
      side: "UNITS",
      priceDisplay: "$61.50",
      stakeCredits: 300,
      deltaCents: 1,
      payoutPotential: 396,
    },
    {
      id: "fill-seed-4",
      timestampIso: new Date(now - 68_000).toISOString(),
      traderHandle: "chloe.nyc",
      traderSource: "QR Street Scan",
      issuerSlug: "zoe-alvarez",
      issuerName: "Zoe Alvarez",
      ticker: "$ZOEA",
      instrument: "Milestone",
      side: "YES",
      priceDisplay: "52¢",
      stakeCredits: 150,
      deltaCents: 1,
      payoutPotential: 288,
    },
    {
      id: "fill-seed-5",
      timestampIso: new Date(now - 95_000).toISOString(),
      traderHandle: "les_foodie",
      traderSource: "QR Street Scan",
      issuerSlug: "marcus-vance",
      issuerName: "Marcus Vance",
      ticker: "$MVNC",
      instrument: "Milestone",
      side: "YES",
      priceDisplay: "78¢",
      stakeCredits: 200,
      deltaCents: 1,
      payoutPotential: 256,
    },
  ]

  const leaderboard: BoothBackerRank[] = [
    {
      id: "lb-1",
      handle: "soho_alex",
      neighborhood: "Prince St Scan",
      equityCredits: 1840,
      pnlPct: 84.0,
      topPickTicker: "$DBRK",
      tradesCount: 6,
      joinedWaitlist: true,
    },
    {
      id: "lb-2",
      handle: "nyu_samir",
      neighborhood: "NYU Walk-Up",
      equityCredits: 1615,
      pnlPct: 61.5,
      topPickTicker: "$KPTL",
      tradesCount: 5,
      joinedWaitlist: true,
    },
    {
      id: "lb-3",
      handle: "chloe.nyc",
      neighborhood: "West Village",
      equityCredits: 1490,
      pnlPct: 49.0,
      topPickTicker: "$ZOEA",
      tradesCount: 4,
      joinedWaitlist: true,
    },
    {
      id: "lb-4",
      handle: "mercer_dan",
      neighborhood: "Mercer St",
      equityCredits: 1320,
      pnlPct: 32.0,
      topPickTicker: "$MAYA",
      tradesCount: 3,
      joinedWaitlist: true,
    },
  ]

  const recentSignups: BoothWaitlistSignup[] = [
    {
      id: "wl-1",
      name: "Alex R.",
      emailMasked: "al***@hey.com",
      backedTicker: "$DBRK",
      backedSide: "YES @ 61¢",
      referralCode: "SOHO-142",
      createdAtIso: new Date(now - 35_000).toISOString(),
    },
    {
      id: "wl-2",
      name: "Samir K.",
      emailMasked: "sk***@nyu.edu",
      backedTicker: "$KPTL",
      backedSide: "UNITS @ $61.50",
      referralCode: "SOHO-141",
      createdAtIso: new Date(now - 110_000).toISOString(),
    },
    {
      id: "wl-3",
      name: "Chloe M.",
      emailMasked: "ch***@gmail.com",
      backedTicker: "$ZOEA",
      backedSide: "YES @ 52¢",
      referralCode: "SOHO-140",
      createdAtIso: new Date(now - 190_000).toISOString(),
    },
  ]

  return {
    version: 1,
    locationLabel: "Floor 01 · Broadway & Prince St, SoHo NYC",
    sessionStatus: "LIVE · SOHO BROADWAY & PRINCE",
    issuers,
    recentTrades,
    leaderboard,
    recentSignups,
    metrics: {
      footTrafficImpressions: 1280,
      qrScans: 364,
      activeTraders: 278,
      totalTrades: 419,
      waitlistSignups: 142,
      socialReceiptShares: 96,
      totalDemoVolume: 230200,
    },
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

function slugifyName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || `issuer-${Date.now().toString(36)}`
  )
}

function deriveTicker(name: string, rawTicker?: string): string {
  if (rawTicker && rawTicker.trim()) {
    const cleaned = rawTicker.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4)
    if (cleaned.length >= 2) return `$${cleaned}`
  }
  const letters = name.toUpperCase().replace(/[^A-Z]/g, "")
  const code = (letters.slice(0, 4) || "PRFL").padEnd(3, "X")
  return `$${code}`
}

function deriveInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "PF"
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0]!}${parts[parts.length - 1]![0]!}`.toUpperCase()
}

export function applyBoothTrade(
  prev: BoothStateSnapshot,
  input: ExecuteBoothTradeInput
): { next: BoothStateSnapshot; trade: BoothTradeEvent } {
  const stake = clamp(Math.round(input.stakeCredits || 100), 25, 2500)
  const target =
    prev.issuers.find((i) => i.slug === input.issuerSlug) ?? prev.issuers[0]!

  const rawImpact = Math.max(1, Math.min(4, Math.round(stake / 120)))
  const signedCentsDelta =
    input.instrument === "Milestone"
      ? input.side === "NO"
        ? -rawImpact
        : rawImpact
      : rawImpact

  const nextYes = clamp(target.yesCents + signedCentsDelta, 8, 94)
  const spotMultiplier = 1 + signedCentsDelta * 0.014
  const nextSpot = Math.max(
    5,
    Number((target.spotPrice * spotMultiplier).toFixed(2))
  )

  const entryCents =
    input.side === "NO" ? 100 - target.yesCents : target.yesCents
  const payoutPotential =
    input.instrument === "Milestone"
      ? Math.round((stake / Math.max(8, entryCents)) * 100)
      : Math.round(stake * 1.32)

  const priceDisplay =
    input.instrument === "Milestone"
      ? `${entryCents}¢`
      : `$${target.spotPrice.toFixed(2)}`

  const handle =
    input.traderHandle?.trim() ||
    `Passerby #${prev.metrics.waitlistSignups + 1}`

  const trade: BoothTradeEvent = {
    id: `fill-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestampIso: new Date().toISOString(),
    traderHandle: handle,
    traderSource: input.traderSource ?? "QR Street Scan",
    issuerSlug: target.slug,
    issuerName: target.name,
    ticker: target.ticker,
    instrument: input.instrument,
    side: input.side,
    priceDisplay,
    stakeCredits: stake,
    deltaCents: signedCentsDelta,
    payoutPotential,
  }

  const nextIssuers = prev.issuers.map((issuer) => {
    if (issuer.slug !== target.slug) return issuer
    const nextSparkline = [...issuer.sparkline.slice(-15), nextYes]
    return {
      ...issuer,
      yesCents: nextYes,
      spotPrice: nextSpot,
      convictionScore: clamp(
        issuer.convictionScore + (signedCentsDelta > 0 ? 1 : -1),
        50,
        99
      ),
      volumeCredits: issuer.volumeCredits + stake,
      backersCount: issuer.backersCount + 1,
      sparkline: nextSparkline,
    }
  })

  let nextLeaderboard = [...prev.leaderboard]
  const existingIdx = nextLeaderboard.findIndex(
    (b) => b.handle.toLowerCase() === handle.toLowerCase()
  )
  if (existingIdx >= 0) {
    const existing = nextLeaderboard[existingIdx]!
    const updatedEquity = existing.equityCredits + Math.round(stake * 0.24)
    nextLeaderboard[existingIdx] = {
      ...existing,
      equityCredits: updatedEquity,
      pnlPct: Number((((updatedEquity - 1000) / 1000) * 100).toFixed(1)),
      topPickTicker: target.ticker,
      tradesCount: existing.tradesCount + 1,
    }
  } else if (!handle.startsWith("Passerby #")) {
    const startEq = 1000 + Math.round(stake * 0.28)
    nextLeaderboard.push({
      id: `lb-${Date.now().toString(36)}`,
      handle,
      neighborhood: "Prince St Scan",
      equityCredits: startEq,
      pnlPct: Number((((startEq - 1000) / 1000) * 100).toFixed(1)),
      topPickTicker: target.ticker,
      tradesCount: 1,
      joinedWaitlist: false,
    })
  }
  nextLeaderboard = nextLeaderboard
    .sort((a, b) => b.equityCredits - a.equityCredits)
    .slice(0, 6)

  const next: BoothStateSnapshot = {
    ...prev,
    version: prev.version + 1,
    issuers: nextIssuers,
    recentTrades: [trade, ...prev.recentTrades].slice(0, 18),
    leaderboard: nextLeaderboard,
    metrics: {
      ...prev.metrics,
      qrScans:
        (input.traderSource ?? "QR Street Scan") === "QR Street Scan"
          ? prev.metrics.qrScans + 1
          : prev.metrics.qrScans,
      activeTraders: prev.metrics.activeTraders + 1,
      totalTrades: prev.metrics.totalTrades + 1,
      totalDemoVolume: prev.metrics.totalDemoVolume + stake,
    },
  }

  return { next, trade }
}

export function applyWalkUpIpo(
  prev: BoothStateSnapshot,
  input: CreateWalkUpIpoInput
): { next: BoothStateSnapshot; issuer: BoothIssuer } {
  const cleanName = input.name.trim() || "Walk-Up Founder"
  const baseSlug = slugifyName(cleanName)
  const slug = prev.issuers.some((i) => i.slug === baseSlug)
    ? `${baseSlug}-${(prev.issuers.length + 1).toString()}`
    : baseSlug
  const ticker = deriveTicker(cleanName, input.ticker)
  const yes = clamp(Math.round(input.initialYesCents || 55), 20, 85)
  const spot = Number((yes * 0.68).toFixed(2))

  const nowStr = new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })

  const issuer: BoothIssuer = {
    slug,
    name: cleanName,
    initials: deriveInitials(cleanName),
    ticker,
    category: (input.category || "Founder") as BoothCategory,
    neighborhood: input.neighborhood.trim() || "SoHo · NYC",
    roleLine: input.roleLine.trim() || "Walk-Up Booth Issuer",
    boothProp: "SoHo Walk-Up Kiosk · Live Lanyard QR",
    bio: `${cleanName} registered at the SoHo kiosk, signed the non-securities exhibition waiver, and listed a verifiable milestone.`,
    milestoneId: `${slug}-m1`,
    milestoneTitle:
      input.milestoneTitle.trim() ||
      "Ship public v1 milestone and reach 1,000 users within 60 days",
    verificationSource:
      input.verificationSource.trim() || "Verified public platform ledger",
    closesIn: "60d",
    yesCents: yes,
    openYesCents: Math.max(15, yes - 3),
    spotPrice: spot,
    openSpotPrice: Number((spot * 0.94).toFixed(2)),
    convictionScore: clamp(Math.round(52 + yes * 0.45), 62, 95),
    incomeCapPct: clamp(Math.round(input.incomeCapPct || 10), 2, 25),
    volumeCredits: 1000,
    backersCount: 1,
    sparkline: [
      Math.max(15, yes - 4),
      Math.max(15, yes - 3),
      Math.max(15, yes - 2),
      Math.max(15, yes - 1),
      yes,
    ],
    accentColor: "#151412",
    waiverSignedAt: `Waiver #NYC-00${prev.issuers.length + 1} · ${nowStr} EST`,
    isWalkUpIpo: true,
  }

  const openingTrade: BoothTradeEvent = {
    id: `ipo-${Date.now().toString(36)}`,
    timestampIso: new Date().toISOString(),
    traderHandle: "GENESIS_OPEN",
    traderSource: "Booth Tablet",
    issuerSlug: issuer.slug,
    issuerName: issuer.name,
    ticker: issuer.ticker,
    instrument: "Milestone",
    side: "YES",
    priceDisplay: `${yes}¢`,
    stakeCredits: 1000,
    deltaCents: 3,
    payoutPotential: Math.round((1000 / yes) * 100),
  }

  const next: BoothStateSnapshot = {
    ...prev,
    version: prev.version + 1,
    issuers: [issuer, ...prev.issuers],
    recentTrades: [openingTrade, ...prev.recentTrades].slice(0, 18),
    metrics: {
      ...prev.metrics,
      totalTrades: prev.metrics.totalTrades + 1,
      totalDemoVolume: prev.metrics.totalDemoVolume + 1000,
    },
  }

  return { next, issuer }
}

function maskEmail(email: string): string {
  const trimmed = email.trim()
  const [local, domain] = trimmed.split("@")
  if (!local || !domain) return "tr***@preflop.co"
  return `${local.slice(0, 2)}***@${domain}`
}

export function applyWaitlistSignup(
  prev: BoothStateSnapshot,
  input: SubmitBoothWaitlistInput
): { next: BoothStateSnapshot; signup: BoothWaitlistSignup } {
  const nextNumber = prev.metrics.waitlistSignups + 1
  const signup: BoothWaitlistSignup = {
    id: `wl-${Date.now().toString(36)}`,
    name: input.name.trim() || `Backer #${nextNumber}`,
    emailMasked: maskEmail(input.email),
    backedTicker: input.backedTicker || "$MAYA",
    backedSide: input.backedSide || "YES @ 68¢",
    referralCode: `SOHO-${nextNumber}`,
    createdAtIso: new Date().toISOString(),
  }

  const cleanHandle = input.name.trim().split(/\s+/)[0]?.toLowerCase() || ""
  const nextLeaderboard = prev.leaderboard.map((entry) =>
    cleanHandle && entry.handle.toLowerCase().includes(cleanHandle)
      ? { ...entry, joinedWaitlist: true }
      : entry
  )

  const next: BoothStateSnapshot = {
    ...prev,
    version: prev.version + 1,
    leaderboard: nextLeaderboard,
    recentSignups: [signup, ...prev.recentSignups].slice(0, 10),
    metrics: {
      ...prev.metrics,
      waitlistSignups: nextNumber,
    },
  }

  return { next, signup }
}

export function applyReceiptShare(prev: BoothStateSnapshot): BoothStateSnapshot {
  return {
    ...prev,
    version: prev.version + 1,
    metrics: {
      ...prev.metrics,
      socialReceiptShares: prev.metrics.socialReceiptShares + 1,
      footTrafficImpressions: prev.metrics.footTrafficImpressions + 45,
    },
  }
}

const globalForBooth = globalThis as unknown as {
  __preflopBoothStateV2?: BoothStateSnapshot
}

export function getServerBoothState(): BoothStateSnapshot {
  if (!globalForBooth.__preflopBoothStateV2) {
    globalForBooth.__preflopBoothStateV2 = createInitialBoothState()
  }
  return globalForBooth.__preflopBoothStateV2
}

export function setServerBoothState(next: BoothStateSnapshot): BoothStateSnapshot {
  globalForBooth.__preflopBoothStateV2 = next
  return next
}
