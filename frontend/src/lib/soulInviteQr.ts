/**
 * Pure TypeScript ISO/IEC 18004 QR encoder (Byte mode, ECC Level Q, Versions 1..6).
 * Zero external network calls or dependencies.
 *
 * Capacity (Byte mode, Level Q, 25% error correction):
 * V1: 11 bytes, V2: 20 bytes, V3: 32 bytes, V4: 46 bytes, V5: 60 bytes, V6: 74 bytes.
 */

type VersionSpec = {
  version: number;
  size: number;
  totalCodewords: number;
  dataCodewords: number;
  eccPerBlock: number;
  blocks: Array<{ count: number; dataCodewords: number }>;
  alignments: number[];
};

const VERSION_SPECS: readonly VersionSpec[] = [
  {
    version: 1,
    size: 21,
    totalCodewords: 26,
    dataCodewords: 13,
    eccPerBlock: 13,
    blocks: [{ count: 1, dataCodewords: 13 }],
    alignments: [],
  },
  {
    version: 2,
    size: 25,
    totalCodewords: 44,
    dataCodewords: 22,
    eccPerBlock: 22,
    blocks: [{ count: 1, dataCodewords: 22 }],
    alignments: [6, 18],
  },
  {
    version: 3,
    size: 29,
    totalCodewords: 70,
    dataCodewords: 34,
    eccPerBlock: 18,
    blocks: [{ count: 2, dataCodewords: 17 }],
    alignments: [6, 22],
  },
  {
    version: 4,
    size: 33,
    totalCodewords: 100,
    dataCodewords: 48,
    eccPerBlock: 26,
    blocks: [{ count: 2, dataCodewords: 24 }],
    alignments: [6, 26],
  },
  {
    version: 5,
    size: 37,
    totalCodewords: 134,
    dataCodewords: 62,
    eccPerBlock: 18,
    blocks: [
      { count: 2, dataCodewords: 15 },
      { count: 2, dataCodewords: 16 },
    ],
    alignments: [6, 30],
  },
  {
    version: 6,
    size: 41,
    totalCodewords: 172,
    dataCodewords: 76,
    eccPerBlock: 24,
    blocks: [{ count: 4, dataCodewords: 19 }],
    alignments: [6, 34],
  },
];

// ECC level Q format indicator = 0b11
const FORMAT_ECC_Q = 0b11;
const FORMAT_MASK = 0x5412;
const FORMAT_POLY = 0x537;

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(function initGaloisField() {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function polyMul(p: number[], q: number[]): number[] {
  const out = new Array<number>(p.length + q.length - 1).fill(0);
  for (let i = 0; i < p.length; i += 1) {
    for (let j = 0; j < q.length; j += 1) {
      out[i + j] ^= gfMul(p[i], q[j]);
    }
  }
  return out;
}

function rsGeneratorPoly(degree: number): number[] {
  let g = [1];
  for (let i = 0; i < degree; i += 1) {
    g = polyMul(g, [1, GF_EXP[i]]);
  }
  return g;
}

function rsComputeRemainder(data: number[], eccLen: number): number[] {
  const gen = rsGeneratorPoly(eccLen);
  const rem = new Array<number>(eccLen).fill(0);
  for (const b of data) {
    const factor = b ^ rem.shift()!;
    rem.push(0);
    if (factor !== 0) {
      for (let i = 0; i < eccLen; i += 1) {
        rem[i] ^= gfMul(gen[i + 1], factor);
      }
    }
  }
  return rem;
}

function selectVersion(byteLen: number): VersionSpec {
  // Byte mode overhead: 4 mode bits + 8 count bits = 12 bits (+ up to 4 terminator bits).
  const requiredDataCodewords = Math.ceil((12 + byteLen * 8) / 8);
  for (const spec of VERSION_SPECS) {
    if (requiredDataCodewords <= spec.dataCodewords) {
      return spec;
    }
  }
  throw new Error(`QR payload too long (${byteLen} bytes, max 74 for Level Q V6).`);
}

function buildCodewords(bytes: Uint8Array, spec: VersionSpec): number[] {
  const bits: number[] = [];
  const pushBits = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i -= 1) {
      bits.push((value >>> i) & 1);
    }
  };

  // Mode indicator: Byte = 0100
  pushBits(0b0100, 4);
  // Character count indicator (8 bits for versions 1..9)
  pushBits(bytes.length, 8);
  for (let i = 0; i < bytes.length; i += 1) {
    pushBits(bytes[i], 8);
  }

  const maxBits = spec.dataCodewords * 8;
  const terminator = Math.min(4, maxBits - bits.length);
  pushBits(0, terminator);
  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let j = 0; j < 8; j += 1) {
      val = (val << 1) | bits[i + j];
    }
    data.push(val);
  }

  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (data.length < spec.dataCodewords) {
    data.push(padBytes[padIdx % 2]);
    padIdx += 1;
  }

  // Split into RS blocks
  const dataBlocks: number[][] = [];
  const eccBlocks: number[][] = [];
  let offset = 0;
  for (const group of spec.blocks) {
    for (let b = 0; b < group.count; b += 1) {
      const slice = data.slice(offset, offset + group.dataCodewords);
      offset += group.dataCodewords;
      dataBlocks.push(slice);
      eccBlocks.push(rsComputeRemainder(slice, spec.eccPerBlock));
    }
  }

  // Interleave data codewords, then ECC codewords
  const out: number[] = [];
  const maxDataLen = Math.max(...dataBlocks.map((blk) => blk.length));
  for (let i = 0; i < maxDataLen; i += 1) {
    for (const blk of dataBlocks) {
      if (i < blk.length) out.push(blk[i]);
    }
  }
  for (let i = 0; i < spec.eccPerBlock; i += 1) {
    for (const ecc of eccBlocks) {
      out.push(ecc[i]);
    }
  }
  return out;
}

function makeMatrix(size: number): (boolean | null)[][] {
  return Array.from({ length: size }, () => Array<boolean | null>(size).fill(null));
}

function setModule(
  grid: (boolean | null)[][],
  reserved: boolean[][],
  r: number,
  c: number,
  val: boolean,
) {
  grid[r][c] = val;
  reserved[r][c] = true;
}

function drawFinderPattern(
  grid: (boolean | null)[][],
  reserved: boolean[][],
  top: number,
  left: number,
  size: number,
) {
  for (let dr = -1; dr <= 7; dr += 1) {
    for (let dc = -1; dc <= 7; dc += 1) {
      const r = top + dr;
      const c = left + dc;
      if (r < 0 || r >= size || c < 0 || c >= size) continue;
      const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
      const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
      const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
      setModule(grid, reserved, r, c, inOuter && (onBorder || inCenter));
    }
  }
}

function drawAlignmentPattern(
  grid: (boolean | null)[][],
  reserved: boolean[][],
  centerR: number,
  centerC: number,
) {
  for (let dr = -2; dr <= 2; dr += 1) {
    for (let dc = -2; dc <= 2; dc += 1) {
      const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
      setModule(grid, reserved, centerR + dr, centerC + dc, dark);
    }
  }
}

function reserveFormatBits(grid: (boolean | null)[][], reserved: boolean[][], size: number) {
  for (let i = 0; i < 9; i += 1) {
    if (i !== 6) {
      setModule(grid, reserved, 8, i, false);
      setModule(grid, reserved, i, 8, false);
    }
  }
  for (let i = 0; i < 8; i += 1) {
    setModule(grid, reserved, 8, size - 1 - i, false);
  }
  for (let i = 0; i < 7; i += 1) {
    setModule(grid, reserved, size - 1 - i, 8, false);
  }
  // Always-dark module at (4*version + 9, 8) == (size - 8, 8)
  setModule(grid, reserved, size - 8, 8, true);
}

function computeFormatBits(maskId: number): number {
  const data = (FORMAT_ECC_Q << 3) | maskId;
  let rem = data << 10;
  for (let i = 14; i >= 10; i -= 1) {
    if ((rem >>> i) & 1) {
      rem ^= FORMAT_POLY << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ FORMAT_MASK;
}

function writeFormatBits(grid: boolean[][], maskId: number) {
  const bits = computeFormatBits(maskId);
  const size = grid.length;
  const bit = (i: number) => Boolean((bits >>> i) & 1);

  for (let i = 0; i <= 5; i += 1) grid[8][i] = bit(14 - i);
  grid[8][7] = bit(8);
  grid[8][8] = bit(7);
  grid[7][8] = bit(6);
  for (let i = 9; i <= 14; i += 1) grid[14 - i][8] = bit(14 - i);

  for (let i = 0; i <= 7; i += 1) grid[8][size - 1 - i] = bit(i);
  for (let i = 8; i <= 14; i += 1) grid[size - 15 + i][8] = bit(i);
}

function maskCondition(maskId: number, r: number, c: number): boolean {
  switch (maskId) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function scorePenalty(grid: boolean[][]): number {
  const size = grid.length;
  let penalty = 0;

  // Rule 1: runs of 5+ same-color modules
  for (let r = 0; r < size; r += 1) {
    let run = 1;
    for (let c = 1; c < size; c += 1) {
      if (grid[r][c] === grid[r][c - 1]) {
        run += 1;
      } else {
        if (run >= 5) penalty += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) penalty += 3 + (run - 5);
  }
  for (let c = 0; c < size; c += 1) {
    let run = 1;
    for (let r = 1; r < size; r += 1) {
      if (grid[r][c] === grid[r - 1][c]) {
        run += 1;
      } else {
        if (run >= 5) penalty += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) penalty += 3 + (run - 5);
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r += 1) {
    for (let c = 0; c < size - 1; c += 1) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
        penalty += 3;
      }
    }
  }

  // Rule 3: finder-like pattern 1:1:3:1:1 with 4 light modules on either side
  const pA = [true, false, true, true, true, false, true, false, false, false, false];
  const pB = [false, false, false, false, true, false, true, true, true, false, true];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c <= size - 11; c += 1) {
      let matchA = true;
      let matchB = true;
      for (let k = 0; k < 11; k += 1) {
        if (grid[r][c + k] !== pA[k]) matchA = false;
        if (grid[r][c + k] !== pB[k]) matchB = false;
      }
      if (matchA || matchB) penalty += 40;
    }
  }
  for (let c = 0; c < size; c += 1) {
    for (let r = 0; r <= size - 11; r += 1) {
      let matchA = true;
      let matchB = true;
      for (let k = 0; k < 11; k += 1) {
        if (grid[r + k][c] !== pA[k]) matchA = false;
        if (grid[r + k][c] !== pB[k]) matchB = false;
      }
      if (matchA || matchB) penalty += 40;
    }
  }

  // Rule 4: dark ratio balance
  let darkCount = 0;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (grid[r][c]) darkCount += 1;
    }
  }
  const percent = (darkCount * 100) / (size * size);
  const k = Math.floor(Math.abs(percent - 50) / 5);
  penalty += k * 10;
  return penalty;
}

export function encodeQrMatrix(text: string): { size: number; modules: boolean[][] } {
  const bytes = new TextEncoder().encode(text);
  const spec = selectVersion(bytes.length);
  const size = spec.size;
  const codewords = buildCodewords(bytes, spec);

  const base = makeMatrix(size);
  const reserved = Array.from({ length: size }, () => Array<boolean>(size).fill(false));

  // Finder patterns + separators
  drawFinderPattern(base, reserved, 0, 0, size);
  drawFinderPattern(base, reserved, 0, size - 7, size);
  drawFinderPattern(base, reserved, size - 7, 0, size);

  // Alignment patterns (skip corners occupied by finders)
  for (const ar of spec.alignments) {
    for (const ac of spec.alignments) {
      if (reserved[ar][ac]) continue;
      drawAlignmentPattern(base, reserved, ar, ac);
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    const dark = i % 2 === 0;
    if (!reserved[6][i]) setModule(base, reserved, 6, i, dark);
    if (!reserved[i][6]) setModule(base, reserved, i, 6, dark);
  }

  // Reserve format info + always-dark module
  reserveFormatBits(base, reserved, size);

  // Place data + ECC bits in standard zig-zag order
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let goingUp = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step += 1) {
      const r = goingUp ? size - 1 - step : step;
      for (let lr = 0; lr < 2; lr += 1) {
        const c = right - lr;
        if (reserved[r][c]) continue;
        let dark = false;
        if (bitIdx < totalBits) {
          dark = Boolean((codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1);
          bitIdx += 1;
        }
        base[r][c] = dark;
      }
    }
    goingUp = !goingUp;
  }

  let bestGrid: boolean[][] | null = null;
  let bestScore = Infinity;
  for (let maskId = 0; maskId < 8; maskId += 1) {
    const candidate: boolean[][] = Array.from({ length: size }, (_, r) =>
      Array.from({ length: size }, (__, c) => {
        const v = Boolean(base[r][c]);
        if (reserved[r][c]) return v;
        return maskCondition(maskId, r, c) ? !v : v;
      }),
    );
    writeFormatBits(candidate, maskId);
    const score = scorePenalty(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestGrid = candidate;
    }
  }

  return { size, modules: bestGrid! };
}

export function qrMatrixToSvgPath(
  modules: boolean[][],
  quietZone = 3,
  clearCenterRadius = 0,
): { viewBox: number; path: string } {
  const size = modules.length;
  const viewBox = size + quietZone * 2;
  const center = (size - 1) / 2;
  const parts: string[] = [];

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (!modules[r][c]) continue;
      if (clearCenterRadius > 0) {
        const dr = r - center;
        const dc = c - center;
        if (Math.hypot(dr, dc) <= clearCenterRadius) continue;
      }
      const x = c + quietZone;
      const y = r + quietZone;
      parts.push(`M${x},${y}h1v1h-1z`);
    }
  }
  return { viewBox, path: parts.join("") };
}
