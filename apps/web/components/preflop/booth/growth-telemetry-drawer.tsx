"use client"

import * as React from "react"
import {
  BarList,
  Panel,
  PanelHeader,
  Pill,
} from "@/components/preflop/primitives"
import type { BoothStateSnapshot } from "@/lib/booth/booth-types"

export function GrowthTelemetryPanel({
  state,
}: {
  state: BoothStateSnapshot
}) {
  const m = state.metrics
  const scanRate = (
    (m.qrScans / Math.max(1, m.footTrafficImpressions)) *
    100
  ).toFixed(1)
  const tradeRate = ((m.activeTraders / Math.max(1, m.qrScans)) * 100).toFixed(
    1
  )
  const waitlistRate = (
    (m.waitlistSignups / Math.max(1, m.activeTraders)) *
    100
  ).toFixed(1)
  const viralK = (
    1 +
    (m.socialReceiptShares / Math.max(1, m.waitlistSignups)) * 0.58
  ).toFixed(2)
  const cac = (4500 / Math.max(1, m.waitlistSignups)).toFixed(2)

  return (
    <div className="mx-auto max-w-[1200px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Editorial Operating Memo Header */}
      <div className="border-b border-rule pb-5">
        <p className="font-mono text-[10.5px] tracking-[0.08em] text-ink-3 uppercase">
          Founding Growth Work-Trial Operating Memo · $4,500 Cap / 14 Days
        </p>
        <h2 className="mt-1.5 font-serif text-[1.75rem] leading-[1.15] text-ink">
          Turning a SoHo Storefront Patio into 2M+ Human-Capital Impressions
        </h2>
        <p className="mt-2 max-w-[74ch] text-[14px] leading-relaxed text-ink-2">
          A physical sidewalk booth by itself reaches 1,200 passersby; its true
          purpose is a{" "}
          <strong className="font-medium text-ink">
            high-contrast live set piece
          </strong>{" "}
          that produces short-form street debate clips, volunteer ego-shares,
          and perforated conviction receipts that pull remote traders into this
          exact online floor.
        </p>
      </div>

      {/* Top Split: Live Telemetry Funnel + Three Compounding Loops */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Panel className="lg:col-span-6">
          <PanelHeader
            title="Live Floor-to-Waitlist Conversion Funnel"
            meta={`$${cac} blended CAC`}
            action={<Pill tone="ok">Target ≥100 Cleared</Pill>}
          />
          <div className="space-y-4 p-5">
            <BarList
              max={m.footTrafficImpressions}
              format={(n) => n.toLocaleString()}
              color="var(--ink)"
              items={[
                {
                  label: "01 · Sidewalk Walk-Bys",
                  value: m.footTrafficImpressions,
                  detail: "100%",
                },
                {
                  label: "02 · Lanyard / Board QR Scans",
                  value: m.qrScans,
                  detail: `${scanRate}%`,
                },
                {
                  label: "03 · Cleared Floor Orders",
                  value: m.activeTraders,
                  detail: `${tradeRate}%`,
                },
                {
                  label: "04 · Waitlist Emails Locked",
                  value: m.waitlistSignups,
                  detail: `${waitlistRate}%`,
                  highlight: true,
                },
                {
                  label: "05 · Conviction Receipts Shared",
                  value: m.socialReceiptShares,
                  detail: `${viralK}× K`,
                },
              ]}
            />

            <div className="grid grid-cols-2 gap-px overflow-hidden rounded border border-rule bg-rule font-mono text-xs tabular-nums">
              <div className="bg-paper px-3 py-2.5">
                <p className="text-[10px] text-ink-3 uppercase">
                  Day-14 Scale Trigger
                </p>
                <p className="mt-1 font-medium text-ok">
                  ≥100 signups + 1 clip &gt;50K views
                </p>
              </div>
              <div className="bg-paper px-3 py-2.5">
                <p className="text-[10px] text-ink-3 uppercase">
                  Day-11 Hard Kill Rule
                </p>
                <p className="mt-1 font-medium text-signal">
                  &lt;10 signups → halt &amp; pivot budget
                </p>
              </div>
            </div>
          </div>
        </Panel>

        <Panel className="lg:col-span-6">
          <PanelHeader
            title="Three Mechanics That Scale 500 Passersby to Millions"
            action={<Pill tone="neutral">Distribution</Pill>}
          />
          <div className="divide-y divide-rule text-[13px]">
            <div className="p-4">
              <p className="font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                Loop 01 · Short-Form Video Set Piece
              </p>
              <p className="mt-1 font-medium text-ink">
                &ldquo;Put $1,000 behind this saxophonist or fade him at 61¢?&rdquo;
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-2">
                Filming strangers debating a real founder or Juilliard musician
                standing three feet away while the 55&Prime; board ticks live behind
                them is native X / Reels / TikTok retention fuel. Every video
                pins the live{" "}
                <code className="rounded bg-paper-sunken px-1 py-0.5 font-mono text-[11px] text-ink">
                  /booth
                </code>{" "}
                link for remote counter-trading.
              </p>
            </div>

            <div className="p-4">
              <p className="font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                Loop 02 · Issuer Ego Distribution
              </p>
              <p className="mt-1 font-medium text-ink">
                Every listed local rallies 30–100 friends to defend their quote
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-2">
                Walk-up volunteers wear a physical{" "}
                <code className="rounded bg-paper-sunken px-1 py-0.5 font-mono text-[11px] text-ink">
                  $TICKER
                </code>{" "}
                pass and immediately post their live quote to group chats and
                Instagram Stories so peers back their Yes contract.
              </p>
            </div>

            <div className="p-4">
              <p className="font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                Loop 03 · Zero-Permit 72-Hour Launch Shortcut
              </p>
              <p className="mt-1 font-medium text-ink">
                Private SoHo storefront threshold vs. 30-day NYC SAPO permit
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-2">
                Instead of stalling on municipal sidewalk permits, we sub-lease
                a private gallery/cafe forecourt on Broadway &amp; Prince
                ($500/day, power + Wi-Fi included, legal private property line
                facing 1,500+ walk-bys/hour).
              </p>
            </div>
          </div>
        </Panel>
      </div>

      {/* Line-Item $4,500 Work-Trial Ledger */}
      <Panel>
        <PanelHeader
          title="14-Day Line-Item Budget Ledger"
          meta="$500 held unspent below $5,000 cap"
          action={<Pill tone="ok">$4,500 Total</Pill>}
        />
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-rule bg-paper font-mono text-[10px] tracking-[0.08em] text-ink-3 uppercase">
                <th className="py-2.5 pr-4 pl-5 font-normal">Days</th>
                <th className="px-4 py-2.5 font-normal">Workstream</th>
                <th className="px-4 py-2.5 font-normal">Execution Deliverable</th>
                <th className="py-2.5 pr-5 pl-4 text-right font-normal">
                  Allocation
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule text-[12.5px]">
              <tr>
                <td className="py-3 pr-4 pl-5 font-mono text-ink-3 whitespace-nowrap">
                  Days 01–03
                </td>
                <td className="px-4 py-3 font-medium text-ink whitespace-nowrap">
                  Venue &amp; Issuers
                </td>
                <td className="px-4 py-3 text-ink-2">
                  Lock 2-day SoHo storefront patio sub-lease ($500×2) + sign 8
                  high-story NYC issuers (founder, busker, hardware builder,
                  chef) under non-securities waivers.
                </td>
                <td className="py-3 pr-5 pl-4 text-right font-mono font-medium text-ink tabular-nums">
                  $1,000
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 pl-5 font-mono text-ink-3 whitespace-nowrap">
                  Days 04–06
                </td>
                <td className="px-4 py-3 font-medium text-ink whitespace-nowrap">
                  Physical Rig
                </td>
                <td className="px-4 py-3 text-ink-2">
                  55&Prime; rolling commercial display rental, architectural
                  A-frame signage, printed lanyard QR passes, 2 kiosk tablets.{" "}
                  <span className="font-medium text-ok">
                    (Software cost: $0 — shipped in this repo.)
                  </span>
                </td>
                <td className="py-3 pr-5 pl-4 text-right font-mono font-medium text-ink tabular-nums">
                  $650
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 pl-5 font-mono text-ink-3 whitespace-nowrap">
                  Days 06–10
                </td>
                <td className="px-4 py-3 font-medium text-ink whitespace-nowrap">
                  Pre-Event Seed
                </td>
                <td className="px-4 py-3 text-ink-2">
                  Geo-fenced NYC founder/creator social teasers, NYU &amp;
                  Columbia builder community drops, and local metro/tech press
                  briefings.
                </td>
                <td className="py-3 pr-5 pl-4 text-right font-mono font-medium text-ink tabular-nums">
                  $1,350
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 pl-5 font-mono text-ink-3 whitespace-nowrap">
                  Day 11
                </td>
                <td className="px-4 py-3 font-medium text-ink whitespace-nowrap">
                  Pop-Up Floor #01
                </td>
                <td className="px-4 py-3 text-ink-2">
                  6-hour live Broadway activation + dedicated run-and-gun street
                  videographer/audio op capturing 12 short-form Jumbotron debate
                  clips.
                </td>
                <td className="py-3 pr-5 pl-4 text-right font-mono font-medium text-ink tabular-nums">
                  $900
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 pl-5 font-mono text-ink-3 whitespace-nowrap">
                  Days 12–14
                </td>
                <td className="px-4 py-3 font-medium text-ink whitespace-nowrap">
                  Clip Push &amp; Floor #02
                </td>
                <td className="px-4 py-3 text-ink-2">
                  Same-night edit &amp; distribution of top 5 street clips
                  funneling remote traders to{" "}
                  <code className="rounded bg-paper-sunken px-1 py-0.5 font-mono text-[11px] text-ink">
                    /booth
                  </code>{" "}
                  + second activation near NYU / Williamsburg reusing hardware.
                </td>
                <td className="py-3 pr-5 pl-4 text-right font-mono font-medium text-ink tabular-nums">
                  $600
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="border-t border-rule-strong bg-paper font-mono text-xs">
                <td className="py-3 pr-4 pl-5 font-semibold text-ink">TOTAL</td>
                <td colSpan={2} className="px-4 py-3 text-ink-3">
                  Unallocated contingency reserve: $500 (strictly ≤$5,000 trial
                  grant)
                </td>
                <td className="py-3 pr-5 pl-4 text-right font-semibold text-ok tabular-nums">
                  $4,500
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Panel>
    </div>
  )
}
