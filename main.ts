// The World in One Day - Friday 27 November 2026
// main.ts: draws the entry image with Node 22 stdlib only. No network,
// no file reads, no dates, no randomness. Fully deterministic.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const W = 1024;
const H = 1024;

// Palette
const NAVY: RGB = [0x1f, 0x2a, 0x44];
const CREAM: RGB = [0xf4, 0xef, 0xe4];
const INK: RGB = [0x11, 0x11, 0x11];
const RED: RGB = [0xb3, 0x23, 0x2a];
const GREY: RGB = [0x6b, 0x6b, 0x6b];
const SEA: RGB = [0xbc, 0xd3, 0xe0];
const LAND: RGB = [0xd9, 0xc4, 0x8f];
const LANDLINE: RGB = [0xb8, 0x9a, 0x5e];
const WHITE: RGB = [0xff, 0xff, 0xff];
const SKY: RGB = [0xcf, 0xe0, 0xea];
const ORANGE: RGB = [0xe0, 0x6a, 0x1a];
const FLAME: RGB = [0xf0, 0x8a, 0x1e];
const DARKGREY: RGB = [0x55, 0x55, 0x55];
const LIGHTGREY: RGB = [0xe3, 0xdd, 0xcd];
const GOLD: RGB = [0xc8, 0x9a, 0x2e];
const GREEN: RGB = [0x2e, 0x6b, 0x34];
const DARKBLUE: RGB = [0x2a, 0x4a, 0x6b];
const LIGHTBLUE: RGB = [0x9a, 0xc2, 0xd8];

type RGB = [number, number, number];

const buf = new Uint8Array(W * H * 3);
for (let i = 0; i < W * H; i++) {
  buf[i * 3] = CREAM[0];
  buf[i * 3 + 1] = CREAM[1];
  buf[i * 3 + 2] = CREAM[2];
}

function px(x: number, y: number, c: RGB): void {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || xi >= W || yi < 0 || yi >= H) return;
  const o = (yi * W + xi) * 3;
  buf[o] = c[0];
  buf[o + 1] = c[1];
  buf[o + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, Math.round(x));
  const y0 = Math.max(0, Math.round(y));
  const x1 = Math.min(W, Math.round(x + w));
  const y1 = Math.min(H, Math.round(y + h));
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const o = (yy * W + xx) * 3;
      buf[o] = c[0];
      buf[o + 1] = c[1];
      buf[o + 2] = c[2];
    }
  }
}

function strokeRect(x: number, y: number, w: number, h: number, c: RGB): void {
  fillRect(x, y, w, 1, c);
  fillRect(x, y + h - 1, w, 1, c);
  fillRect(x, y, 1, h, c);
  fillRect(x + w - 1, y, 1, h, c);
}

function line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  let ax = Math.round(x0);
  let ay = Math.round(y0);
  const bx = Math.round(x1);
  const by = Math.round(y1);
  const dx = Math.abs(bx - ax);
  const dy = Math.abs(by - ay);
  const sx = ax < bx ? 1 : -1;
  const sy = ay < by ? 1 : -1;
  let err = dx - dy;
  for (;;) {
    px(ax, ay, c);
    if (ax === bx && ay === by) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      ax += sx;
    }
    if (e2 < dx) {
      err += dx;
      ay += sy;
    }
  }
}

function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r * r) px(cx + x, cy + y, c);
    }
  }
}

function fillPoly(points: [number, number][], c: RGB): void {
  if (points.length < 3) return;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [, y] of points) {
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[(i + 1) % points.length];
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
        xs.push(x0 + ((y - y0) / (y1 - y0)) * (x1 - x0));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const xa = Math.max(0, Math.ceil(xs[k]));
      const xb = Math.min(W - 1, Math.floor(xs[k + 1]));
      for (let x = xa; x <= xb; x++) px(x, y, c);
    }
  }
}

function polyLine(points: [number, number][], c: RGB): void {
  for (let i = 0; i < points.length; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[(i + 1) % points.length];
    line(x0, y0, x1, y1, c);
  }
}

// 5x7 bitmap font, uppercase only. Each glyph is 7 rows of 5 cells.
const FONT: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "##..#", "#.#.#", "#..##", "#..##", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "...#.", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  "'": ["..#..", "..#..", "..#..", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "(": ["...##", "..#..", ".#...", ".#...", ".#...", "..#..", "...##"],
  ")": ["##...", "..#..", "...#.", "...#.", "...#.", "..#..", "##..."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  "&": [".###.", "#...#", "#...#", ".#.#.", "#.#..", "#.#.#", ".##.#"],
  "%": ["##..#", "##.#.", "...#.", "..#..", ".#...", "#.###", "#..##"],
};

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale;
}

function drawText(x: number, y: number, s: string, scale: number, c: RGB): void {
  let cx = Math.round(x);
  const cy = Math.round(y);
  for (const ch of s) {
    const g = FONT[ch] ?? FONT[" "];
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === "#") {
          fillRect(cx + col * scale, cy + r * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}

function drawTextCentered(cx: number, y: number, s: string, scale: number, c: RGB): void {
  drawText(cx - textWidth(s, scale) / 2, y, s, scale, c);
}

function wrapText(s: string, maxW: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur === "" ? w : cur + " " + w;
    if (textWidth(test, scale) <= maxW) {
      cur = test;
    } else {
      if (cur !== "") lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// ---- PNG encoder (zlib deflate, own CRC32, IHDR/IDAT/IEND only) ----
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(data: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(buf.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- Story data (all verified in 27 Nov 2026 editions) ----
interface Story {
  n: number;
  kicker: string;
  head: string[];
  deck: string[];
  icon: string;
  lon: number;
  lat: number;
  dx: number;
  dy: number;
}

const LEADS: Story[] = [
  {
    n: 1, kicker: "NEW ZEALAND - WELLINGTON",
    head: ["NEW ZEALAND DECIDES TODAY"],
    deck: ["FINAL COUNT DUE AT 2PM", "400,000 SPECIAL VOTES SETTLE IT"],
    icon: "ballot", lon: 174, lat: -41, dx: 0, dy: 0,
  },
  {
    n: 2, kicker: "USA - EAST COAST",
    head: ["STORM WRECKS THANKSGIVING"],
    deck: ["900,000 WITHOUT POWER", "100TH PARADE MOVES TO SATURDAY"],
    icon: "storm", lon: -77, lat: 39, dx: 0, dy: 0,
  },
  {
    n: 3, kicker: "THAILAND - BANGKOK",
    head: ["BLAST RIPS BANGKOK REFINERY"],
    deck: ["NINE HURT, THREE CRITICAL", "ALL UNITS SHUT, CAUSE UNKNOWN"],
    icon: "fire", lon: 100, lat: 13, dx: 0, dy: 0,
  },
];

const FEATURED: Story[] = [
  {
    n: 4, kicker: "KUWAIT",
    head: ["TWO ITALIANS KILLED", "IN DRONE ATTACK"],
    deck: ["IRANIAN DRONE KILLS TWO", "ITALIAN TECHNICIANS"],
    icon: "blast", lon: 48, lat: 29, dx: 0, dy: 0,
  },
  {
    n: 5, kicker: "UKRAINE - KYIV",
    head: ["ZELENSKYY WARNS OF", "MASS STRIKE AHEAD"],
    deck: ["RUSSIA READYING NEW", "ATTACK, KYIV SAYS"],
    icon: "warn", lon: 30, lat: 50, dx: 0, dy: 0,
  },
  {
    n: 6, kicker: "NORTH KOREA",
    head: ["PYONGYANG HALTS", "MISSILE SHIPMENTS"],
    deck: ["MISSILE SUPPLY TO RUSSIA", "PAUSED AFTER A ROW"],
    icon: "missile", lon: 126, lat: 39, dx: 0, dy: 0,
  },
  {
    n: 7, kicker: "TRADE - USA",
    head: ["TRUMP UNVEILS NEW", "TARIFFS"],
    deck: ["CHINA MAY RETALIATE;", "INDIA WARNS OF JOB LOSSES"],
    icon: "trade", lon: 116, lat: 40, dx: -16, dy: -12,
  },
  {
    n: 8, kicker: "GAZA",
    head: ["FRESH STRIKES KILL 10", "IN GAZA"],
    deck: ["HAMAS WEIGHS RESPONSE", "AS CEASEFIRE FRAYS"],
    icon: "flame", lon: 34.4, lat: 31.4, dx: 0, dy: 0,
  },
  {
    n: 9, kicker: "EUROPE - BRUSSELS",
    head: ["EU SPLIT OVER 1.6", "TRILLION EURO BUDGET"],
    deck: ["UKRAINE LOAN AND LONG", "BUDGET STILL UNSETTLED"],
    icon: "coins", lon: 4.4, lat: 50.8, dx: 0, dy: 0,
  },
  {
    n: 10, kicker: "ISRAEL",
    head: ["EISENKOT STRIKES DEAL", "WITH THE LEFT"],
    deck: ["EX-GENERAL JOINS FORCES", "WITH LEFT-WING PARTIES"],
    icon: "flag", lon: 34.8, lat: 32.1, dx: 16, dy: -14,
  },
  {
    n: 11, kicker: "CRICKET - DOHA",
    head: ["TEENAGER SMASHES 204", "OFF 53 BALLS"],
    deck: ["15-YEAR-OLD VAIBHAV", "SOORYAVANSHI STARS"],
    icon: "cricket", lon: 51.5, lat: 25.3, dx: 14, dy: 12,
  },
  {
    n: 12, kicker: "TENNIS",
    head: ["SINNER OUT OF", "AUSTRALIAN OPEN"],
    deck: ["KNEE SURGERY RULES OUT", "TWO-TIME CHAMPION"],
    icon: "tennis", lon: 145, lat: -38, dx: 0, dy: 0,
  },
  {
    n: 13, kicker: "EGYPT - CAIRO",
    head: ["TANKER FIRE KILLS 31", "NEAR CAIRO"],
    deck: ["BLAZE ENGULFS TANKER", "ON ROAD NEAR CAPITAL"],
    icon: "truck", lon: 31.2, lat: 30, dx: -14, dy: 12,
  },
  {
    n: 14, kicker: "SOUTH AFRICA",
    head: ["RAMAPHOSA WINS COURT", "BID"],
    deck: ["IMPEACHMENT REPORT", "OVERTURNED BY JUDGE"],
    icon: "court", lon: 28.2, lat: -25.7, dx: 0, dy: 0,
  },
  {
    n: 15, kicker: "UNITED KINGDOM",
    head: ["MIGRATION FALLS TO", "LOWEST SINCE 1997"],
    deck: ["LOWEST SINCE 1997,", "PANDEMIC YEARS ASIDE"],
    icon: "plane", lon: -0.1, lat: 51.5, dx: -14, dy: -10,
  },
];

const ALSO: string[] = [
  "16. SAUDI STOPS TWO HOUTHI MISSILES",
  "17. PAKISTAN, SAUDI, TURKEY DEFENCE TALKS",
  "18. RESCUE GOES ON AT ILLEGAL GOLD MINE",
  "19. KARACHI FLAT COLLAPSE KILLS 3",
  "20. KIM VOWS MORE NUCLEAR WEAPONS",
  "21. NATO SPY SUSPECT STAYS IN JAIL",
  "22. CHINA: INDIA BORDER GENERALLY STABLE",
  "23. JAPAN SCHOOL ABSENCES HIT RECORD",
  "24. BARRETT TO CAPTAIN ALL BLACKS",
  "25. INDIA A MEET SRI LANKA A IN SEMI",
  "26. BLACK FRIDAY: PRICES UP AT 1 IN 3",
  "27. CHINA SHUTS GOLF COURSES IN CLAMPDOWN",
  "28. LEAD, ARSENIC IN THAI RIVER SHELLFISH",
  "29. CHINA WARNS JAPAN OVER SOUTH CHINA SEA",
  "30. MYANMAR REJECTS GENOCIDE RULING PARTS",
  "31. POLICE RAID TOP EXAM SCORER IN AI PROBE",
  "32. WEDDING DRAWS 400,000 GUESTS",
  "33. GUKESH-SINDAROV GAME 3 ENDS IN DRAW",
  "34. FIFA HIT BY CYBERATTACK, DATA STOLEN",
  "35. DEPARDIEU TO STAND TRIAL OVER 2018 CASE",
];

// ---- Small icons (flat shapes, drawn in the icon strip of each cell) ----
function drawIcon(kind: string, x: number, y: number, s: number): void {
  // s = strip height; icons are drawn inside a box of about s x s at (x, y)
  const cx = x + s / 2;
  const cy = y + s / 2;
  if (kind === "blast") {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      line(cx, cy, cx + Math.cos(a) * s * 0.48, cy + Math.sin(a) * s * 0.48, ORANGE);
      line(cx, cy, cx + Math.cos(a + 0.4) * s * 0.3, cy + Math.sin(a + 0.4) * s * 0.3, FLAME);
    }
    fillCircle(cx, cy, s * 0.16, RED);
  } else if (kind === "warn") {
    fillPoly([[cx, y + 2], [x + s - 2, y + s - 2], [x + 2, y + s - 2]], GOLD);
    fillRect(cx - 1, y + s * 0.32, 3, s * 0.3, INK);
    fillRect(cx - 1, y + s * 0.72, 3, 3, INK);
  } else if (kind === "missile") {
    fillPoly([[x + 4, y + s - 6], [x + s * 0.45, y + 4], [x + s * 0.6, y + 8], [x + s - 4, y + s * 0.55]], DARKGREY);
    fillCircle(x + s * 0.62, y + s * 0.45, 3, RED);
    line(x + 2, y + s - 2, x + s - 2, y + 2, RED);
    line(x + 2, y + 2, x + s - 2, y + s - 2, RED);
  } else if (kind === "trade") {
    line(x + 3, y + s * 0.3, x + s - 6, y + s * 0.3, GREEN);
    fillPoly([[x + s - 6, y + s * 0.3], [x + s - 12, y + s * 0.12], [x + s - 12, y + s * 0.48]], GREEN);
    line(x + 3, y + s * 0.72, x + s - 6, y + s * 0.72, RED);
    fillPoly([[x + 3, y + s * 0.72], [x + 9, y + s * 0.54], [x + 9, y + s * 0.9]], RED);
  } else if (kind === "flame") {
    fillPoly([[cx, y + 2], [x + s * 0.8, y + s * 0.55], [x + s * 0.62, y + s - 2], [x + s * 0.38, y + s - 2], [x + s * 0.2, y + s * 0.55]], ORANGE);
    fillPoly([[cx, y + s * 0.45], [x + s * 0.66, y + s * 0.75], [x + s * 0.55, y + s - 2], [x + s * 0.45, y + s - 2], [x + s * 0.34, y + s * 0.75]], FLAME);
  } else if (kind === "coins") {
    fillCircle(cx - 5, cy - 4, 7, GOLD);
    fillCircle(cx + 5, cy - 2, 7, GOLD);
    fillCircle(cx, cy + 5, 7, GOLD);
    drawText(cx - 3, cy - 7, "1", 1, INK);
  } else if (kind === "flag") {
    fillRect(x + 4, y + 2, 2, s - 4, DARKGREY);
    fillPoly([[x + 6, y + 2], [x + s - 2, y + 6], [x + 6, y + 11]], NAVY);
    fillPoly([[x + 6, y + 11], [x + s - 2, y + 15], [x + 6, y + 19]], WHITE);
    strokeRect(x + 6, y + 2, s - 8, 17, INK);
  } else if (kind === "cricket") {
    line(x + s * 0.2, y + s - 3, x + s * 0.55, y + s * 0.25, [0x8a, 0x6b, 0x3a]);
    fillRect(x + s * 0.5, y + s * 0.1, 7, 12, [0xd9, 0xc4, 0x8f]);
    strokeRect(x + s * 0.5, y + s * 0.1, 7, 12, INK);
    fillCircle(x + s * 0.78, y + s * 0.72, 5, RED);
  } else if (kind === "tennis") {
    fillCircle(cx, cy, s * 0.42, [0xc8, 0xd6, 0x2e]);
    line(cx - 8, cy - 8, cx - 2, cy, WHITE);
    line(cx + 2, cy, cx + 8, cy + 8, WHITE);
    line(cx - 8, cy + 8, cx - 2, cy, WHITE);
    line(cx + 2, cy, cx + 8, cy - 8, WHITE);
  } else if (kind === "truck") {
    fillRect(x + 2, y + s * 0.45, s * 0.55, s * 0.35, DARKBLUE);
    fillRect(x + s * 0.6, y + s * 0.55, s * 0.3, s * 0.25, DARKBLUE);
    fillCircle(x + s * 0.25, y + s * 0.82, 4, INK);
    fillCircle(x + s * 0.7, y + s * 0.82, 4, INK);
    fillPoly([[cx, y + 2], [x + s * 0.62, y + s * 0.4], [x + s * 0.38, y + s * 0.4]], ORANGE);
  } else if (kind === "court") {
    fillRect(x + 2, y + 2, s - 4, 3, DARKGREY);
    for (let i = 0; i < 3; i++) fillRect(x + 5 + i * 9, y + 6, 4, s - 12, DARKGREY);
    fillRect(x + 2, y + s - 5, s - 4, 3, DARKGREY);
  } else if (kind === "plane") {
    fillPoly([[x + 3, cy], [x + s - 3, cy - 5], [x + s - 3, cy + 5]], NAVY);
    fillPoly([[cx - 2, cy - 2], [cx + 4, cy - 12], [cx + 8, cy - 2]], NAVY);
    fillPoly([[cx - 2, cy + 2], [cx + 4, cy + 12], [cx + 8, cy + 2]], NAVY);
  } else if (kind === "ballot") {
    fillRect(x + s * 0.2, y + s * 0.45, s * 0.6, s * 0.4, NAVY);
    fillRect(x + s * 0.3, y + s * 0.35, s * 0.4, 3, INK);
    line(x + s * 0.3, y + s * 0.6, x + s * 0.45, y + s * 0.75, WHITE);
    line(x + s * 0.45, y + s * 0.75, x + s * 0.75, y + s * 0.35, WHITE);
  } else if (kind === "storm") {
    fillCircle(cx - 8, cy - 2, 7, DARKGREY);
    fillCircle(cx + 2, cy - 5, 8, DARKGREY);
    fillCircle(cx + 9, cy, 6, DARKGREY);
    line(cx - 6, cy + 8, cx - 9, cy + 14, DARKBLUE);
    line(cx + 1, cy + 8, cx - 2, cy + 14, DARKBLUE);
    line(cx + 8, cy + 8, cx + 5, cy + 14, DARKBLUE);
  } else if (kind === "fire") {
    fillPoly([[cx, y + 2], [x + s * 0.85, y + s * 0.6], [x + s * 0.65, y + s - 2], [x + s * 0.35, y + s - 2], [x + s * 0.15, y + s * 0.6]], ORANGE);
    fillPoly([[cx, y + s * 0.45], [x + s * 0.68, y + s * 0.78], [x + s * 0.55, y + s - 2], [x + s * 0.45, y + s - 2], [x + s * 0.32, y + s * 0.78]], FLAME);
  }
}

// ---- Lead scenes (drawn panels above each lead story) ----
function drawLeadScene(n: number, x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, SKY);
  strokeRect(x, y, w, h, INK);
  if (n === 1) {
    // Parliament building with ballot boxes
    fillRect(x + 20, y + h - 42, w - 40, 42, NAVY);
    fillRect(x + 14, y + h - 48, w - 28, 6, WHITE);
    for (let i = 0; i < 5; i++) {
      fillRect(x + 34 + i * 56, y + h - 38, 10, 30, WHITE);
    }
    fillPoly([[x + 20, y + h - 48], [x + w / 2, y + 12], [x + w - 20, y + h - 48]], NAVY);
    fillRect(x + w / 2 - 4, y + 22, 8, 20, GOLD);
    // ballot box in front
    fillRect(x + w - 78, y + h - 30, 46, 30, RED);
    fillRect(x + w - 70, y + h - 36, 30, 6, INK);
    line(x + w - 68, y + h - 18, x + w - 58, y + h - 8, WHITE);
    line(x + w - 58, y + h - 8, x + w - 40, y + h - 26, WHITE);
    fillCircle(x + w - 34, y + 20, 12, WHITE);
    drawText(x + w - 38, y + 16, "NZ", 1, NAVY);
  } else if (n === 2) {
    // Storm clouds, rain, deflated parade balloon
    fillRect(x, y, w, 34, DARKGREY);
    fillCircle(x + 50, y + 26, 22, DARKGREY);
    fillCircle(x + 110, y + 20, 26, DARKGREY);
    fillCircle(x + 180, y + 26, 22, DARKGREY);
    fillCircle(x + 250, y + 22, 24, DARKGREY);
    fillCircle(x + 300, y + 28, 18, DARKGREY);
    for (let i = 0; i < 10; i++) {
      line(x + 18 + i * 32, y + 44, x + 12 + i * 32, y + 58, DARKBLUE);
    }
    // deflated balloon sagging on the ground
    fillCircle(x + w / 2, y + h - 14, 26, RED);
    fillRect(x + w / 2 - 26, y + h - 16, 52, 16, RED);
    line(x + w / 2 - 20, y + h - 22, x + w / 2 + 20, y + h - 22, [0x7a, 0x1a, 0x1e]);
    line(x + w / 2 - 14, y + h - 30, x + w / 2 - 6, y + h - 18, [0x7a, 0x1a, 0x1e]);
    line(x + w / 2 + 8, y + h - 30, x + w / 2 + 16, y + h - 18, [0x7a, 0x1a, 0x1e]);
    // lightning bolt
    fillPoly(
      [[x + 40, y + 46], [x + 56, y + 46], [x + 46, y + 66], [x + 58, y + 66], [x + 34, y + 88], [x + 44, y + 68], [x + 34, y + 68]],
      GOLD,
    );
  } else {
    // Refinery towers, flame, smoke
    fillRect(x, y + h - 26, w, 26, DARKGREY);
    fillRect(x + 30, y + 18, 22, h - 44, DARKGREY);
    fillRect(x + 62, y + 30, 18, h - 56, DARKGREY);
    fillRect(x + 92, y + 10, 26, h - 36, DARKGREY);
    fillRect(x + 130, y + 34, 16, h - 60, DARKGREY);
    fillRect(x + 200, y + 22, 60, h - 48, [0x8a, 0x8a, 0x8a]);
    fillRect(x + 210, y + 30, 12, 12, INK);
    fillRect(x + 232, y + 30, 12, 12, INK);
    // flame
    fillPoly(
      [[x + 150, y + 14], [x + 178, y + 46], [x + 168, y + h - 26], [x + 140, y + h - 26], [x + 132, y + 46]],
      ORANGE,
    );
    fillPoly(
      [[x + 154, y + 34], [x + 170, y + 56], [x + 164, y + h - 26], [x + 148, y + h - 26], [x + 142, y + 56]],
      FLAME,
    );
    // smoke
    fillCircle(x + 240, y + 16, 14, [0x99, 0x99, 0x99]);
    fillCircle(x + 262, y + 10, 11, [0xaa, 0xaa, 0xaa]);
    fillCircle(x + 282, y + 16, 9, [0x99, 0x99, 0x99]);
  }
  // story number badge, top-left of the scene
  fillRect(x + 4, y + 4, 24, 24, RED);
  drawText(x + 4 + (24 - textWidth(String(n), 2)) / 2, y + 9, String(n), 2, WHITE);
}

// ---- World map ----
const MAP_X = 12;
const MAP_Y = 686;
const MAP_W = 478;
const MAP_H = 262;

const CONTINENTS: [number, number][][] = [
  // North America
  [[-168, 66], [-140, 70], [-120, 71], [-100, 68], [-85, 66], [-80, 73], [-70, 62], [-60, 55], [-55, 47], [-60, 45], [-65, 44], [-70, 42], [-75, 35], [-81, 26], [-84, 30], [-90, 21], [-97, 16], [-92, 15], [-86, 12], [-80, 9], [-77, 7], [-83, 9], [-90, 14], [-95, 16], [-100, 18], [-105, 20], [-110, 23], [-115, 29], [-120, 34], [-125, 40], [-125, 49], [-130, 55], [-140, 60], [-155, 58], [-165, 60]],
  // Greenland
  [[-58, 64], [-45, 60], [-32, 68], [-20, 70], [-25, 76], [-40, 80], [-55, 76], [-58, 70]],
  // South America
  [[-80, 9], [-77, 7], [-75, 10], [-70, 11], [-65, 10], [-60, 8], [-55, 5], [-50, 0], [-45, -3], [-40, -5], [-35, -8], [-40, -20], [-48, -25], [-50, -30], [-55, -35], [-60, -38], [-65, -45], [-68, -47], [-70, -54], [-66, -55], [-70, -50], [-73, -40], [-73, -30], [-70, -20], [-75, -15], [-77, -8], [-80, -3]],
  // Europe
  [[-10, 36], [-9, 38], [-9, 43], [-2, 44], [-2, 48], [0, 50], [2, 51], [5, 53], [8, 55], [8, 57], [10, 59], [12, 58], [18, 56], [21, 55], [24, 58], [21, 60], [24, 62], [28, 62], [30, 60], [30, 66], [25, 70], [18, 70], [12, 68], [5, 62], [5, 58], [0, 55], [-5, 50], [-8, 48], [-10, 43]],
  // Africa
  [[-17, 15], [-16, 20], [-15, 27], [-10, 31], [-5, 35], [0, 36], [10, 37], [15, 32], [20, 32], [25, 31], [30, 31], [34, 28], [36, 24], [38, 18], [40, 15], [43, 12], [48, 11], [51, 11], [48, 5], [44, 0], [40, -5], [40, -12], [36, -18], [33, -25], [30, -30], [26, -34], [20, -35], [16, -30], [14, -22], [12, -15], [12, -8], [9, -1], [9, 4], [4, 6], [-4, 5], [-8, 5], [-13, 8], [-15, 12]],
  // Asia
  [[30, 36], [33, 36], [36, 36], [40, 38], [42, 41], [45, 42], [48, 44], [50, 46], [52, 48], [55, 50], [58, 52], [60, 55], [65, 60], [68, 66], [70, 68], [75, 72], [80, 73], [90, 75], [100, 76], [110, 74], [120, 73], [130, 72], [140, 72], [150, 70], [160, 70], [170, 67], [178, 66], [175, 64], [170, 60], [165, 60], [162, 56], [160, 52], [156, 50], [150, 45], [142, 42], [140, 38], [135, 35], [130, 33], [127, 35], [126, 38], [122, 38], [120, 32], [122, 28], [120, 22], [114, 22], [110, 20], [108, 18], [105, 10], [103, 8], [100, 7], [98, 10], [97, 15], [95, 16], [92, 21], [89, 22], [86, 20], [82, 16], [80, 13], [77, 8], [75, 12], [73, 18], [70, 21], [66, 25], [62, 25], [58, 26], [56, 27], [52, 28], [50, 30], [48, 30], [45, 32], [42, 35], [38, 36], [35, 36]],
  // Australia
  [[113, -22], [114, -28], [115, -33], [118, -35], [124, -33], [129, -32], [134, -33], [137, -35], [140, -38], [145, -38], [150, -37], [153, -32], [153, -27], [150, -22], [146, -19], [144, -14], [142, -11], [137, -12], [135, -12], [132, -11], [130, -13], [126, -14], [122, -17], [118, -20], [114, -21]],
  // New Zealand
  [[167, -45], [169, -42], [172, -41], [175, -38], [177, -38], [178, -37], [176, -40], [174, -42], [171, -44], [168, -46]],
  // Indonesia
  [[95, 5], [98, 3], [100, 0], [103, -2], [106, -6], [110, -7], [114, -8], [118, -9], [120, -10], [123, -9], [126, -6], [129, -3], [131, -1], [135, -3], [138, -6], [140, -8], [138, -8], [134, -4], [130, -2], [126, -4], [122, -8], [118, -10], [114, -8], [110, -6], [106, -4], [102, 0], [98, 3]],
  // Japan
  [[130, 31], [132, 33], [134, 34], [136, 35], [138, 35], [140, 37], [141, 39], [141, 41], [143, 43], [145, 44], [143, 42], [141, 40], [139, 38], [137, 36], [135, 34], [133, 33]],
  // United Kingdom
  [[-5, 50], [-3, 53], [-5, 56], [-4, 58], [-2, 58], [0, 55], [1, 52], [0, 51], [-3, 50]],
  // Borneo
  [[109, 1], [111, 3], [114, 4], [117, 6], [118, 2], [116, -2], [113, -3], [110, -1]],
  // Madagascar
  [[44, -16], [47, -15], [50, -16], [50, -20], [47, -25], [44, -25], [43, -20]],
];

function mapX(lon: number): number {
  return MAP_X + ((lon + 180) / 360) * MAP_W;
}
function mapY(lat: number): number {
  return MAP_Y + ((90 - lat) / 150) * MAP_H;
}

function drawMap(): void {
  fillRect(MAP_X, MAP_Y, MAP_W, MAP_H, SEA);
  strokeRect(MAP_X, MAP_Y, MAP_W, MAP_H, INK);
  for (const cont of CONTINENTS) {
    const pts = cont.map(([lo, la]) => [mapX(lo), mapY(la)] as [number, number]);
    fillPoly(pts, LAND);
    polyLine(pts, LANDLINE);
  }
  const all = [...LEADS, ...FEATURED];
  for (const s of all) {
    const tx = mapX(s.lon);
    const ty = mapY(s.lat);
    const dx = tx + s.dx;
    const dy = ty + s.dy;
    if (s.dx !== 0 || s.dy !== 0) {
      line(tx, ty, dx, dy, INK);
      fillCircle(tx, ty, 2, INK);
    }
    fillCircle(dx, dy, 9, RED);
    fillCircle(dx, dy, 7, RED);
    strokeRect(dx - 9, dy - 9, 18, 18, WHITE);
    const label = String(s.n);
    drawText(dx - textWidth(label, 1) / 2, dy - 3, label, 1, WHITE);
  }
}

// ---- Page layout ----
function drawMasthead(): void {
  fillRect(0, 0, W, 116, NAVY);
  drawText(12, 12, "THE WORLD IN ONE DAY", 1, WHITE);
  const right = "35 STORIES - 6 CONTINENTS - ONE DAY";
  drawText(W - 12 - textWidth(right, 1), 12, right, 1, WHITE);
  drawTextCentered(W / 2, 40, "FRIDAY 27 NOVEMBER 2026", 5, WHITE);
  fillRect(0, 116, W, 4, RED);
}

function drawLeads(): void {
  const colW = 326;
  const xs = [12, 349, 686];
  const y0 = 124;
  for (let i = 0; i < 3; i++) {
    const s = LEADS[i];
    const x = xs[i];
    drawLeadScene(s.n, x, y0, colW, 90);
    drawText(x, y0 + 98, s.kicker, 1, RED);
    const headLines = wrapText(s.head.join(" "), colW - 12, 2).slice(0, 2);
    let hy = y0 + 112;
    for (const ln of headLines) {
      drawText(x, hy, ln, 2, INK);
      hy += 18;
    }
    let dy = y0 + 112 + headLines.length * 18 + 6;
    for (const ln of s.deck) {
      drawText(x, dy, ln, 1, INK);
      dy += 11;
    }
    fillRect(x, 336, colW, 2, LIGHTGREY);
  }
}

function drawFeatured(): void {
  const colW = 244;
  const rowH = 98;
  const xs = [12, 264, 516, 768];
  const ys = [348, 452, 556];
  for (let i = 0; i < 12; i++) {
    const s = FEATURED[i];
    const x = xs[i % 4];
    const y = ys[Math.floor(i / 4)];
    strokeRect(x, y, colW, rowH, LIGHTGREY);
    drawIcon(s.icon, x + 4, y + 3, 26);
    // number badge at right of icon strip
    fillRect(x + colW - 28, y + 4, 24, 24, RED);
    drawText(x + colW - 28 + (24 - textWidth(String(s.n), 2)) / 2, y + 9, String(s.n), 2, WHITE);
    drawText(x + 36, y + 8, s.kicker, 1, RED);
    const headLines = wrapText(s.head.join(" "), colW - 12, 2).slice(0, 2);
    let hy = y + 36;
    for (const ln of headLines) {
      drawText(x + 6, hy, ln, 2, INK);
      hy += 18;
    }
    let dy = y + 74;
    for (const ln of s.deck) {
      drawText(x + 6, dy, ln, 1, INK);
      dy += 10;
    }
  }
}

function drawBottomBand(): void {
  drawText(12, 660, "WHERE IT HAPPENED", 2, NAVY);
  drawText(502, 660, "ALSO ON FRIDAY 27 NOVEMBER", 2, NAVY);
  drawMap();
  drawText(12, 958, "NUMBERED DOTS MARK STORIES 1-15.", 1, GREY);
  const colA = 502;
  const colB = 758;
  for (let i = 0; i < 20; i++) {
    const col = i < 10 ? colA : colB;
    const row = i % 10;
    drawText(col, 690 + row * 27, ALSO[i], 1, INK);
  }
}

function drawFooter(): void {
  drawTextCentered(
    W / 2,
    990,
    "EVERY STORY HAPPENED OR WAS FIRST REPORTED ON FRIDAY 27 NOVEMBER 2026.",
    1,
    GREY,
  );
  drawTextCentered(
    W / 2,
    1004,
    "DISPUTED CLAIMS ARE ATTRIBUTED. SOURCES: AP, REUTERS, AFP, BBC, AL JAZEERA, UN NEWS. ORIGINAL DRAWINGS.",
    1,
    GREY,
  );
}

drawMasthead();
drawLeads();
drawFeatured();
drawBottomBand();
drawFooter();

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(`${outDir}/entry.png`, encodePNG());
