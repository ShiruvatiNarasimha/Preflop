/**
 * Pure zero-dependency ISO/IEC 18004 QR Code Matrix Encoder (Byte Mode, ECC Level L, Versions 1-6).
 * Generates 100% camera-scannable vector QR matrices offline and online without external HTTP image services.
 */

interface VersionSpec {
  version: number
  size: number
  dataCodewords: number
  ecCodewordsPerBlock: number
  numBlocks: number
  alignmentCenters: number[]
}

const VERSION_SPECS_L: VersionSpec[] = [
  { version: 1, size: 21, dataCodewords: 19, ecCodewordsPerBlock: 7, numBlocks: 1, alignmentCenters: [] },
  { version: 2, size: 25, dataCodewords: 34, ecCodewordsPerBlock: 10, numBlocks: 1, alignmentCenters: [6, 18] },
  { version: 3, size: 29, dataCodewords: 55, ecCodewordsPerBlock: 15, numBlocks: 1, alignmentCenters: [6, 22] },
  { version: 4, size: 33, dataCodewords: 80, ecCodewordsPerBlock: 20, numBlocks: 1, alignmentCenters: [6, 26] },
  { version: 5, size: 37, dataCodewords: 108, ecCodewordsPerBlock: 26, numBlocks: 1, alignmentCenters: [6, 30] },
  { version: 6, size: 41, dataCodewords: 136, ecCodewordsPerBlock: 18, numBlocks: 2, alignmentCenters: [6, 34] },
]

// GF(256) lookup tables with primitive polynomial 0x11d
const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)

;(function initGfTables() {
  let x = 1
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x
    GF_LOG[x] = i
    x <<= 1
    if ((x & 0x100) !== 0) {
      x ^= 0x11d
    }
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255]!
  }
})()

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0
  return GF_EXP[(GF_LOG[a]! + GF_LOG[b]!) % 255]!
}

function buildRsGenerator(degree: number): Uint8Array {
  let poly = new Uint8Array([1])
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1)
    const root = GF_EXP[i]!
    for (let j = 0; j < poly.length; j++) {
      next[j] = (next[j]! ^ poly[j]!) & 0xff
      next[j + 1] = (next[j + 1]! ^ gfMul(poly[j]!, root)) & 0xff
    }
    poly = next
  }
  return poly
}

function computeRsRemainder(data: Uint8Array, degree: number): Uint8Array {
  const gen = buildRsGenerator(degree)
  const rem = new Uint8Array(degree)
  for (let i = 0; i < data.length; i++) {
    const factor = (data[i]! ^ rem[0]!) & 0xff
    for (let j = 0; j < degree - 1; j++) {
      rem[j] = rem[j + 1]!
    }
    rem[degree - 1] = 0
    for (let j = 0; j < degree; j++) {
      rem[j] = (rem[j]! ^ gfMul(gen[j + 1]!, factor)) & 0xff
    }
  }
  return rem
}

function computeFormatBits(eccLevelBits: number, mask: number): number {
  const data5 = ((eccLevelBits & 0x03) << 3) | (mask & 0x07)
  let rem = data5 << 10
  for (let bit = 14; bit >= 10; bit--) {
    if (((rem >>> bit) & 1) !== 0) {
      rem ^= 0x537 << (bit - 10)
    }
  }
  return (((data5 << 10) | rem) ^ 0x5412) & 0x7fff
}

function maskCondition(mask: number, row: number, col: number): boolean {
  switch (mask) {
    case 0:
      return (row + col) % 2 === 0
    case 1:
      return row % 2 === 0
    case 2:
      return col % 3 === 0
    case 3:
      return (row + col) % 3 === 0
    case 4:
      return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0
    case 5:
      return ((row * col) % 2) + ((row * col) % 3) === 0
    case 6:
      return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0
    default:
      return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0
  }
}

function computePenalty(grid: boolean[][]): number {
  const size = grid.length
  let penalty = 0

  // Rule 1: 5+ consecutive same-color modules in rows/cols
  for (let r = 0; r < size; r++) {
    let runColor = grid[r]![0]
    let runLen = 1
    for (let c = 1; c < size; c++) {
      if (grid[r]![c] === runColor) {
        runLen++
        if (runLen === 5) penalty += 3
        else if (runLen > 5) penalty += 1
      } else {
        runColor = grid[r]![c]
        runLen = 1
      }
    }
  }
  for (let c = 0; c < size; c++) {
    let runColor = grid[0]![c]
    let runLen = 1
    for (let r = 1; r < size; r++) {
      if (grid[r]![c] === runColor) {
        runLen++
        if (runLen === 5) penalty += 3
        else if (runLen > 5) penalty += 1
      } else {
        runColor = grid[r]![c]
        runLen = 1
      }
    }
  }

  // Rule 2: 2x2 same-color blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = grid[r]![c]
      if (
        v === grid[r]![c + 1] &&
        v === grid[r + 1]![c] &&
        v === grid[r + 1]![c + 1]
      ) {
        penalty += 3
      }
    }
  }

  return penalty
}

export function encodeQrMatrix(input: string): boolean[][] {
  const utf8 = new TextEncoder().encode(input)
  // Max bytes in V6-L is 134 (136 codewords - 2 header bytes); truncate safely if ever exceeded
  const payload = utf8.length > 134 ? utf8.slice(0, 134) : utf8

  const spec =
    VERSION_SPECS_L.find((s) => payload.length + 2 <= s.dataCodewords) ??
    VERSION_SPECS_L[VERSION_SPECS_L.length - 1]!

  // Build bit buffer: Mode 0100 (4 bits) + Length (8 bits) + Payload + Terminator
  const totalDataBits = spec.dataCodewords * 8
  const bits: number[] = []
  const pushBits = (val: number, count: number) => {
    for (let i = count - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1)
    }
  }

  pushBits(0b0100, 4)
  pushBits(payload.length, 8)
  for (let i = 0; i < payload.length; i++) {
    pushBits(payload[i]!, 8)
  }

  const terminatorLen = Math.min(4, totalDataBits - bits.length)
  pushBits(0, terminatorLen)

  while (bits.length % 8 !== 0) {
    bits.push(0)
  }

  const dataBytes = new Uint8Array(spec.dataCodewords)
  const filledBytes = bits.length / 8
  for (let i = 0; i < filledBytes; i++) {
    let byte = 0
    for (let b = 0; b < 8; b++) {
      byte = (byte << 1) | bits[i * 8 + b]!
    }
    dataBytes[i] = byte
  }

  const padBytes = [0xec, 0x11]
  for (let i = filledBytes; i < spec.dataCodewords; i++) {
    dataBytes[i] = padBytes[(i - filledBytes) % 2]!
  }

  // Split into RS blocks & interleave
  const dataPerBlock = spec.dataCodewords / spec.numBlocks
  const dataBlocks: Uint8Array[] = []
  const ecBlocks: Uint8Array[] = []

  for (let b = 0; b < spec.numBlocks; b++) {
    const slice = dataBytes.slice(b * dataPerBlock, (b + 1) * dataPerBlock)
    dataBlocks.push(slice)
    ecBlocks.push(computeRsRemainder(slice, spec.ecCodewordsPerBlock))
  }

  const interleaved: number[] = []
  for (let i = 0; i < dataPerBlock; i++) {
    for (let b = 0; b < spec.numBlocks; b++) {
      interleaved.push(dataBlocks[b]![i]!)
    }
  }
  for (let i = 0; i < spec.ecCodewordsPerBlock; i++) {
    for (let b = 0; b < spec.numBlocks; b++) {
      interleaved.push(ecBlocks[b]![i]!)
    }
  }

  const size = spec.size
  const modules: boolean[][] = Array.from({ length: size }, () =>
    Array<boolean>(size).fill(false)
  )
  const isFunction: boolean[][] = Array.from({ length: size }, () =>
    Array<boolean>(size).fill(false)
  )

  const setFunc = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return
    modules[r]![c] = dark
    isFunction[r]![c] = true
  }

  // 1. Finder patterns + 1-module white separators
  const drawFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr
        const c = left + dc
        if (r < 0 || r >= size || c < 0 || c >= size) continue
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6
        const onOuterBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4
        setFunc(r, c, inOuter && (onOuterBorder || inCore))
      }
    }
  }

  drawFinder(0, 0)
  drawFinder(0, size - 7)
  drawFinder(size - 7, 0)

  // 2. Alignment patterns
  const centers = spec.alignmentCenters
  for (let i = 0; i < centers.length; i++) {
    for (let j = 0; j < centers.length; j++) {
      if (
        (i === 0 && j === 0) ||
        (i === 0 && j === centers.length - 1) ||
        (i === centers.length - 1 && j === 0)
      ) {
        continue
      }
      const cr = centers[i]!
      const cc = centers[j]!
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc))
          setFunc(cr + dr, cc + dc, dist !== 1)
        }
      }
    }
  }

  // 3. Timing patterns
  for (let i = 8; i < size - 8; i++) {
    if (!isFunction[6]![i]) setFunc(6, i, i % 2 === 0)
    if (!isFunction[i]![6]) setFunc(i, 6, i % 2 === 0)
  }

  // 4. Dark module & reserved format info slots
  setFunc(4 * spec.version + 9, 8, true)

  for (let i = 0; i <= 8; i++) {
    if (!isFunction[8]![i]) setFunc(8, i, false)
    if (!isFunction[i]![8]) setFunc(i, 8, false)
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, false)
  }
  for (let i = 0; i < 7; i++) {
    setFunc(size - 1 - i, 8, false)
  }

  // 5. Place interleaved data + EC bits in upward/downward 2-col zigzag
  const streamBits: boolean[] = []
  for (const byte of interleaved) {
    for (let b = 7; b >= 0; b--) {
      streamBits.push(((byte >>> b) & 1) === 1)
    }
  }

  let bitIdx = 0
  let upward = true
  for (let rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
    if (rightCol === 6) rightCol = 5
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step
      for (let dx = 0; dx <= 1; dx++) {
        const c = rightCol - dx
        if (!isFunction[r]![c]) {
          modules[r]![c] = bitIdx < streamBits.length ? streamBits[bitIdx]! : false
          bitIdx++
        }
      }
    }
    upward = !upward
  }

  // 6. Pick lowest-penalty mask among 0..7 and stamp format info (ECC L = 0b01)
  const writeFormat = (grid: boolean[][], mask: number) => {
    const fmt = computeFormatBits(0b01, mask)
    const getBit = (i: number) => ((fmt >>> i) & 1) === 1

    // Top-left copy
    for (let i = 0; i <= 5; i++) grid[i]![8] = getBit(i)
    grid[7]![8] = getBit(6)
    grid[8]![8] = getBit(7)
    grid[8]![7] = getBit(8)
    for (let i = 9; i <= 14; i++) grid[8]![14 - i] = getBit(i)

    // Split copy
    for (let i = 0; i <= 7; i++) grid[8]![size - 1 - i] = getBit(i)
    for (let i = 8; i <= 14; i++) grid[size - 15 + i]![8] = getBit(i)
  }

  let bestGrid = modules
  let bestPenalty = Number.POSITIVE_INFINITY

  for (let mask = 0; mask < 8; mask++) {
    const candidate = modules.map((row, r) =>
      row.map((cell, c) =>
        !isFunction[r]![c] && maskCondition(mask, r, c) ? !cell : cell
      )
    )
    writeFormat(candidate, mask)
    const p = computePenalty(candidate)
    if (p < bestPenalty) {
      bestPenalty = p
      bestGrid = candidate
    }
  }

  return bestGrid
}
