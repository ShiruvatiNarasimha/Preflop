export type BoothCategory = "Founder" | "Creator" | "Builder" | "Athlete" | "Culinary" | "Filmmaker"

export interface BoothIssuer {
  slug: string
  name: string
  initials: string
  ticker: string
  category: BoothCategory
  neighborhood: string
  roleLine: string
  boothProp: string
  bio: string
  milestoneId: string
  milestoneTitle: string
  verificationSource: string
  closesIn: string
  yesCents: number
  openYesCents: number
  spotPrice: number
  openSpotPrice: number
  convictionScore: number
  incomeCapPct: number
  volumeCredits: number
  backersCount: number
  sparkline: number[]
  accentColor: string
  waiverSignedAt: string
  isWalkUpIpo?: boolean
}

export interface BoothTradeEvent {
  id: string
  timestampIso: string
  traderHandle: string
  traderSource: "QR Street Scan" | "Booth Tablet" | "Remote Stream"
  issuerSlug: string
  issuerName: string
  ticker: string
  instrument: "Milestone" | "Trajectory"
  side: "YES" | "NO" | "UNITS"
  priceDisplay: string
  stakeCredits: number
  deltaCents: number
  payoutPotential: number
}

export interface BoothBackerRank {
  id: string
  handle: string
  neighborhood: string
  equityCredits: number
  pnlPct: number
  topPickTicker: string
  tradesCount: number
  joinedWaitlist: boolean
}

export interface BoothWaitlistSignup {
  id: string
  name: string
  emailMasked: string
  backedTicker: string
  backedSide: string
  referralCode: string
  createdAtIso: string
}

export interface BoothMetrics {
  footTrafficImpressions: number
  qrScans: number
  activeTraders: number
  totalTrades: number
  waitlistSignups: number
  socialReceiptShares: number
  totalDemoVolume: number
}

export interface BoothStateSnapshot {
  version: number
  locationLabel: string
  sessionStatus: "LIVE · SOHO BROADWAY & PRINCE"
  issuers: BoothIssuer[]
  recentTrades: BoothTradeEvent[]
  leaderboard: BoothBackerRank[]
  recentSignups: BoothWaitlistSignup[]
  metrics: BoothMetrics
}

export interface ExecuteBoothTradeInput {
  issuerSlug: string
  instrument: "Milestone" | "Trajectory"
  side: "YES" | "NO" | "UNITS"
  stakeCredits: number
  traderHandle?: string
  traderSource?: "QR Street Scan" | "Booth Tablet" | "Remote Stream"
}

export interface CreateWalkUpIpoInput {
  name: string
  ticker?: string
  category: BoothCategory
  neighborhood: string
  roleLine: string
  milestoneTitle: string
  verificationSource: string
  initialYesCents: number
  incomeCapPct: number
}

export interface SubmitBoothWaitlistInput {
  name: string
  email: string
  backedTicker: string
  backedSide: string
}
