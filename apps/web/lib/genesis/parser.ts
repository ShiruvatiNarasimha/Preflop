import { deterministicHash } from "./math"
import type {
  Comparator,
  MarketCategory,
  MilestoneContract,
  ResolutionSource,
} from "./types"

const VAGUE_TERMS = [
  "successful",
  "popular",
  "famous",
  "big",
  "dominant",
  "soon",
  "eventually",
  "significant",
  "major",
  "viral",
]

export interface ParseMilestoneResult {
  contract: MilestoneContract
  warnings: string[]
  scaledownCompression?: {
    usedLiveApi: boolean
    originalChars: number
    compressedChars: number
    savingsPct: number
  }
}

/**
 * Optional ScaleDown API compression helper (https://api.scaledown.xyz/compress/raw/).
 * Never alters deterministic probability math; used strictly to compress/extract
 * raw issuer prose when an operator supplies a ScaleDown API key.
 */
export async function compressWithScaleDown(params: {
  text: string
  prompt: string
  apiKey?: string
}): Promise<{
  text: string
  usedLiveApi: boolean
  originalChars: number
  compressedChars: number
  savingsPct: number
}> {
  const originalChars = params.text.length
  const key = params.apiKey || process.env.SCALEDOWN_API_KEY
  if (!key || originalChars < 80) {
    return {
      text: params.text,
      usedLiveApi: false,
      originalChars,
      compressedChars: originalChars,
      savingsPct: 0,
    }
  }

  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 3500)
    const res = await fetch("https://api.scaledown.xyz/compress/raw/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
      },
      body: JSON.stringify({
        context: params.text,
        prompt: params.prompt,
        scaledown: { rate: "auto" },
      }),
      signal: controller.signal,
    })
    clearTimeout(timeout)

    if (res.ok) {
      const data = (await res.json()) as {
        compressed_prompt?: string
        results?: { compressed_prompt?: string }
      }
      const compressed =
        data.compressed_prompt ?? data.results?.compressed_prompt ?? params.text
      const compressedChars = compressed.length
      const savingsPct =
        originalChars > 0
          ? Math.max(
              0,
              Math.round(((originalChars - compressedChars) / originalChars) * 100)
            )
          : 0
      return {
        text: compressed,
        usedLiveApi: true,
        originalChars,
        compressedChars,
        savingsPct,
      }
    }
  } catch {
    // Graceful deterministic fallback — never blocks contract parsing
  }

  return {
    text: params.text,
    usedLiveApi: false,
    originalChars,
    compressedChars: originalChars,
    savingsPct: 0,
  }
}

/**
 * Deterministic Natural-Language Milestone Contract Parser + Ambiguity Auditor.
 * Guarantees 0 malformed contracts are accepted silently without explicit warnings.
 */
export function parseMilestoneQuestion(params: {
  question: string
  subjectName?: string
  category?: MarketCategory
}): ParseMilestoneResult {
  const raw = params.question.trim()
  const lower = raw.toLowerCase()
  const warnings: string[] = []
  let ambiguityScore = 8 // baseline residual legal/operational ambiguity

  // 1. Infer Category
  let category: MarketCategory = params.category ?? "Founder"
  if (!params.category) {
    if (
      lower.includes("neurips") ||
      lower.includes("icml") ||
      lower.includes("iclr") ||
      lower.includes("paper") ||
      lower.includes("dr.") ||
      lower.includes("citation")
    ) {
      category = "Researcher"
    } else if (
      lower.includes("subscriber") ||
      lower.includes("youtube") ||
      lower.includes("views") ||
      lower.includes("podcast") ||
      lower.includes("followers")
    ) {
      category = "Creator"
    }
  }

  // 2. Extract Subject Name
  let subjectName = params.subjectName?.trim() || ""
  if (!subjectName) {
    const willMatch = raw.match(
      /will\s+([A-Z][A-Za-z0-9.'-]+(?:\s+[A-Z][A-Za-z0-9.'-]+){0,2})/
    )
    subjectName = willMatch?.[1]?.replace(/'s$/i, "") ?? "Unassigned Issuer"
    if (subjectName === "Unassigned Issuer") {
      warnings.push("Subject entity could not be unambiguously extracted.")
      ambiguityScore += 22
    }
  }

  // 3. Extract Metric
  let metric = "Milestone Outcome"
  if (lower.includes("arr")) metric = "Trailing-12-Month ARR (USD)"
  else if (lower.includes("revenue") || lower.includes("mrr"))
    metric = "Verified Revenue (USD)"
  else if (lower.includes("subscriber")) metric = "Verified Subscribers"
  else if (lower.includes("paper") || lower.includes("publish"))
    metric = "First-Author Peer-Reviewed Publication"
  else if (lower.includes("series a") || lower.includes("raise"))
    metric = "Priced Equity Financing"
  else {
    warnings.push(
      "Metric is not mapped to a standard resolution taxonomy; manual oracle definition required."
    )
    ambiguityScore += 16
  }

  // 4. Extract Comparator & Numeric Threshold
  let comparator: Comparator = ">="
  if (lower.includes("below") || lower.includes("under") || lower.includes("<= ")) {
    comparator = "<="
  } else if (lower.includes("publish") || lower.includes("close")) {
    comparator = "="
  }

  let threshold: number | string = "Verified Occurrence"
  const moneyMatch = raw.match(/\$([0-9,.]+)\s*([kmbKMB])?/)
  const countMatch = raw.match(/([0-9]{1,3}(?:,[0-9]{3})+|[0-9]+(?:\.[0-9]+)?\s*[kKmM])\s+(?:verified\s+)?(?:subscribers|users|customers|views)/i)

  if (moneyMatch) {
    const baseNum = Number(moneyMatch[1]!.replace(/,/g, ""))
    const suffix = (moneyMatch[2] || "").toLowerCase()
    const mult =
      suffix === "b" ? 1e9 : suffix === "m" ? 1e6 : suffix === "k" ? 1e3 : 1
    threshold = Math.round(baseNum * mult)
  } else if (countMatch) {
    const cleaned = countMatch[1]!.replace(/,/g, "").trim().toLowerCase()
    const mult = cleaned.endsWith("m") ? 1e6 : cleaned.endsWith("k") ? 1e3 : 1
    threshold = Math.round(parseFloat(cleaned) * mult)
  } else if (
    lower.includes("neurips") ||
    lower.includes("icml") ||
    lower.includes("iclr")
  ) {
    threshold = "Accepted at NeurIPS, ICML, or ICLR"
  } else {
    warnings.push(
      "No explicit quantitative threshold detected. Add a numeric target or named venue."
    )
    ambiguityScore += 24
  }

  // 5. Extract Deadline (ISO YYYY-MM-DD or Month DD, YYYY)
  let deadline = ""
  const isoMatch = raw.match(/\b(202[6-9]|203[0-5])-(\d{2})-(\d{2})\b/)
  const monthMatch = raw.match(
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(202[6-9]|203[0-5])\b/i
  )
  if (isoMatch) {
    deadline = isoMatch[0]
  } else if (monthMatch) {
    const parsed = new Date(`${monthMatch[1]} ${monthMatch[2]}, ${monthMatch[3]} UTC`)
    if (!Number.isNaN(parsed.getTime())) {
      deadline = parsed.toISOString().slice(0, 10)
    }
  }

  if (!deadline) {
    deadline = "UNSPECIFIED"
    warnings.push(
      "Missing explicit UTC resolution deadline (YYYY-MM-DD). Cannot open for trading until dated."
    )
    ambiguityScore += 28
  }

  // 6. Check Vague / Subjective Language
  for (const term of VAGUE_TERMS) {
    if (lower.includes(term)) {
      warnings.push(`Subjective term "${term}" increases dispute risk.`)
      ambiguityScore += 14
    }
  }

  if (raw.length < 20) {
    warnings.push("Milestone question is too short to specify objective settlement.")
    ambiguityScore += 25
  }

  // 7. Assign Resolution Sources Hierarchy
  const resolutionSources: ResolutionSource[] =
    category === "Founder"
      ? [
          {
            name: "Audited Financial Attestation / Stripe / Carta Read-Only Feed",
            tier: "primary",
          },
          {
            name: "Issuer Board-Approved Press Release + CPA Letter",
            tier: "secondary",
          },
        ]
      : category === "Researcher"
        ? [
            {
              name: "Official Conference Proceedings (NeurIPS / ICML / ICLR / OpenReview)",
              tier: "primary",
            },
            {
              name: "DBLP / Semantic Scholar Verified Proceedings Index",
              tier: "secondary",
            },
          ]
        : [
            {
              name: "YouTube Data API v3 Verified Channel Statistics",
              tier: "primary",
            },
            {
              name: "Archived Public Channel Snapshot (UTC 23:59)",
              tier: "secondary",
            },
          ]

  const finalAmbiguity = Math.min(100, ambiguityScore)
  const slugBase = subjectName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  const id = `ms-${slugBase || "custom"}-${deterministicHash(raw).slice(0, 6)}`

  return {
    contract: {
      id,
      subjectId: slugBase || "custom-issuer",
      subjectName,
      category,
      question: raw,
      metric,
      comparator,
      threshold,
      deadline,
      resolutionSources,
      ambiguityScore: finalAmbiguity,
      ambiguityFlags: warnings,
      status: finalAmbiguity <= 25 ? "approved" : "draft",
      version: 1,
      createdAt: "2026-12-03",
    },
    warnings,
  }
}
