"use client"

import * as React from "react"
import { cn } from "@workspace/ui/lib/utils"
import { encodeQrMatrix } from "@/lib/booth/qr-svg"

export function BoothQrCode({
  value,
  size = 112,
  className,
  darkColor = "#111110",
  lightColor = "#FFFFFF",
}: {
  value: string
  size?: number
  className?: string
  darkColor?: string
  lightColor?: string
}) {
  const { gridSize, pathD } = React.useMemo(() => {
    const matrix = encodeQrMatrix(value || "https://preflop.co/booth")
    const n = matrix.length
    const quiet = 3
    let d = ""
    for (let r = 0; r < n; r++) {
      const row = matrix[r]!
      for (let c = 0; c < n; c++) {
        if (row[c]) {
          d += `M${c + quiet} ${r + quiet}h1v1h-1z`
        }
      }
    }
    return { gridSize: n + quiet * 2, pathD: d }
  }, [value])

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${gridSize} ${gridSize}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`QR code for ${value}`}
      className={cn("block shrink-0 rounded-md select-none", className)}
    >
      <rect width={gridSize} height={gridSize} fill={lightColor} rx={1.5} />
      <path d={pathD} fill={darkColor} />
    </svg>
  )
}
