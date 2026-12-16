import crypto from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";
import subsetFont from "subset-font";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(__dirname, "config.json");
const DATA_PATH = path.join(__dirname, "data", "github.json");
const CARDS_DIR = path.join(__dirname, "cards");
const README_PATH = path.join(ROOT, "README.md");

const FONT_400_PATH = path.join(
  ROOT,
  "node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2"
);
const FONT_700_PATH = path.join(
  ROOT,
  "node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2"
);

// 5x7 bitmap pixel font for uppercase letters, digits, and punctuation
const PIXEL_FONT_5X7 = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  0: ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
  1: ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  2: ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  3: ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  4: ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  5: ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  6: ["01110", "10000", "11110", "10001", "10001", "10001", "01110"],
  7: ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  8: ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  9: ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

// Custom line-art fallback icons when simple-icons doesn't include a brand
const LINE_ICONS = {
  linkedin: [
    '<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    '<line x1="8" y1="10.5" x2="8" y2="16.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    '<circle cx="8" cy="7.5" r="1" fill="currentColor"/>',
    '<path d="M12 16.5v-3.5a2 2 0 0 1 4 0v3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    '<line x1="12" y1="10.5" x2="12" y2="16.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  ].join(""),
  email: [
    '<rect x="2.5" y="4.5" width="19" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    '<path d="M3.5 6l8.5 6.5L20.5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  ].join(""),
  repo: [
    '<rect x="4" y="3" width="16" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    '<line x1="8" y1="3" x2="8" y2="21" stroke="currentColor" stroke-width="1.8"/>',
    '<line x1="11.5" y1="8" x2="16.5" y2="8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  ].join(""),
  code: [
    '<polyline points="8 7 3 12 8 17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    '<polyline points="16 7 21 12 16 17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    '<line x1="14" y1="5" x2="10" y2="19" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  ].join(""),
};

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shortHash(text) {
  return crypto.createHash("sha1").update(text).digest("hex").slice(0, 7);
}

function hexToLuminance(hex) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function resolveBrandIcon(iconKey, mode, theme) {
  const si = iconKey?.startsWith("si") ? simpleIcons[iconKey] : null;
  if (si) {
    let color = `#${si.hex}`;
    const lum = hexToLuminance(color);
    if (mode === "dark" && lum < 0.14) color = theme.text;
    if (mode === "light" && lum > 0.85) color = theme.text;
    return { kind: "si", path: si.path, color };
  }
  const line = LINE_ICONS[iconKey] || LINE_ICONS.code;
  return { kind: "line", markup: line, color: theme.accentBright || theme.squares[3] };
}

function renderIconSvg(icon, x, y, size) {
  const scale = size / 24;
  if (icon.kind === "si") {
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})"><path d="${icon.path}" fill="${icon.color}"/></g>`;
  }
  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})" color="${icon.color}">${icon.markup}</g>`;
}

function buildSampleData(username) {
  const weeks = [];
  const end = new Date("2026-12-16T00:00:00Z");
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 52 * 7 - start.getUTCDay());
  const rand = seededRand(4472026);
  let totalContributions = 0;

  for (let w = 0; w < 53; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      const cur = new Date(start);
      cur.setUTCDate(start.getUTCDate() + w * 7 + d);
      if (cur > end) break;
      const dateStr = cur.toISOString().slice(0, 10);
      // Create a visible streak around weeks 28-30 plus natural activity
      const inPeak = w >= 28 && w <= 30 && !(w === 28 && d < 2);
      const r = rand();
      let level = 0;
      let count = 0;
      if (inPeak) {
        level = 2 + Math.floor(r * 3);
        count = 3 + Math.floor(r * 7);
      } else if (r > 0.56) {
        level = r > 0.92 ? 4 : r > 0.82 ? 3 : r > 0.7 ? 2 : 1;
        count = level * 2 - (r > 0.75 ? 0 : 1);
      }
      totalContributions += count;
      days.push({ date: dateStr, count, level });
    }
    weeks.push(days);
  }

  return {
    isSample: true,
    username,
    followers: 12,
    stats: {
      commits: 342,
      prs: 28,
      issues: 14,
      stars: 19,
      repos: 28,
    },
    languages: [
      { name: "JavaScript", size: 480000, percent: 48 },
      { name: "TypeScript", size: 220000, percent: 22 },
      { name: "CSS", size: 140000, percent: 14 },
      { name: "HTML", size: 110000, percent: 11 },
      { name: "C++", size: 50000, percent: 5 },
    ],
    calendar: {
      totalContributions,
      weeks,
      longestStreak: { count: 19, start: "2026-07-14", end: "2026-08-01" },
      currentStreak: { count: 4, start: "2026-12-13", end: "2026-12-16" },
    },
  };
}

function formatShortDate(iso) {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatDateRange(start, end) {
  if (!start || !end) return "No active streak";
  const s = new Date(`${start}T00:00:00Z`);
  const e = new Date(`${end}T00:00:00Z`);
  const fmt = (d, withYear = false) =>
    d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      ...(withYear ? { year: "numeric" } : {}),
      timeZone: "UTC",
    });
  if (s.getUTCFullYear() === e.getUTCFullYear()) {
    return `${fmt(s)} – ${fmt(e, true)}`;
  }
  return `${fmt(s, true)} – ${fmt(e, true)}`;
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = text.trim().split(/\s+/);
  const lines = [];
  let current = "";
  let idx = 0;
  for (; idx < words.length; idx++) {
    const word = words[idx];
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) {
        current = "";
        break;
      }
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (idx < words.length && lines.length > 0) {
    lines[lines.length - 1] = lines[lines.length - 1].replace(/[.,;:\s]+$/, "") + "…";
  }
  return lines;
}

class FontSubsetter {
  constructor(buf400, buf700) {
    this.buf400 = buf400;
    this.buf700 = buf700;
    this.cache = new Map();
  }

  async cssFor(text) {
    const unique = [...new Set([" ", ...text])].sort().join("");
    if (this.cache.has(unique)) {
      return this.cache.get(unique);
    }
    const [sub400, sub700] = await Promise.all([
      subsetFont(this.buf400, unique, { targetFormat: "woff2" }),
      subsetFont(this.buf700, unique, { targetFormat: "woff2" }),
    ]);
    const css = [
      `@font-face { font-family: 'JetBrains Mono'; font-style: normal; font-weight: 400; font-display: block; src: url('data:font/woff2;base64,${sub400.toString("base64")}') format('woff2'); }`,
      `@font-face { font-family: 'JetBrains Mono'; font-style: normal; font-weight: 700; font-display: block; src: url('data:font/woff2;base64,${sub700.toString("base64")}') format('woff2'); }`,
    ].join("\n");
    this.cache.set(unique, css);
    return css;
  }
}

async function extractDirectAvatarUri(photoCfg) {
  const absPath = path.join(ROOT, photoCfg.path);
  const meta = await sharp(absPath).metadata();
  const c = photoCfg.crop || { left: 0, top: 0, width: 1, height: 1 };
  const left = Math.max(0, Math.round((meta.width || 360) * c.left));
  const top = Math.max(0, Math.round((meta.height || 360) * c.top));
  const width = Math.min((meta.width || 360) - left, Math.round((meta.width || 360) * c.width));
  const height = Math.min((meta.height || 360) - top, Math.round((meta.height || 360) * c.height));

  const { data, info } = await sharp(absPath)
    .extract({ left, top, width, height })
    .resize(360, 360, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Flood-fill outer uniform white/border background to transparent so the portrait blends into both dark and light cards
  const w = info.width;
  const h = info.height;
  const cornerR = data[0];
  const cornerG = data[1];
  const cornerB = data[2];
  const cornerA = data[3];
  if (cornerA > 200) {
    const visited = new Uint8Array(w * h);
    const isNearCorner = (idx) => {
      if (data[idx * 4 + 3] < 40) return true;
      const dr = data[idx * 4] - cornerR;
      const dg = data[idx * 4 + 1] - cornerG;
      const db = data[idx * 4 + 2] - cornerB;
      return Math.sqrt(dr * dr + dg * dg + db * db) < 22;
    };
    const queue = [];
    for (let x = 0; x < w; x++) {
      if (isNearCorner(x)) { visited[x] = 1; queue.push(x); }
    }
    for (let y = 1; y < h - 1; y++) {
      const l = y * w;
      const r = y * w + w - 1;
      if (isNearCorner(l)) { visited[l] = 1; queue.push(l); }
      if (isNearCorner(r)) { visited[r] = 1; queue.push(r); }
    }
    while (queue.length > 0) {
      const cur = queue.pop();
      data[cur * 4 + 3] = 0;
      const cx = cur % w;
      const cy = Math.floor(cur / w);
      const nbs = [
        cx > 0 ? cur - 1 : -1,
        cx < w - 1 ? cur + 1 : -1,
        cy > 0 ? cur - w : -1,
        cy < h - 1 ? cur + w : -1,
      ];
      for (const n of nbs) {
        if (n >= 0 && !visited[n] && isNearCorner(n)) {
          visited[n] = 1;
          queue.push(n);
        }
      }
    }
    // Soften 1px white anti-aliased edge around the cutout
    for (let i = 0; i < w * h; i++) {
      if (visited[i]) continue;
      const cx = i % w;
      const cy = Math.floor(i / w);
      const touches =
        (cx > 0 && visited[i - 1]) ||
        (cx < w - 1 && visited[i + 1]) ||
        (cy > 0 && visited[i - w]) ||
        (cy < h - 1 && visited[i + w]);
      if (touches) {
        const lumPx = (data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]) / 3;
        if (lumPx > 195) data[i * 4 + 3] = Math.round(data[i * 4 + 3] * 0.25);
      }
    }
  }

  const buf = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toBuffer();

  return `data:image/png;base64,${buf.toString("base64")}`;
}

async function extractPortraitGrid(photoCfg) {
  const absPath = path.join(ROOT, photoCfg.path);
  const meta = await sharp(absPath).metadata();
  const c = photoCfg.crop || { left: 0, top: 0, width: 1, height: 1 };
  const left = Math.max(0, Math.round((meta.width || 200) * c.left));
  const top = Math.max(0, Math.round((meta.height || 200) * c.top));
  const width = Math.min((meta.width || 200) - left, Math.round((meta.width || 200) * c.width));
  const height = Math.min((meta.height || 200) - top, Math.round((meta.height || 200) * c.height));

  const { data } = await sharp(absPath)
    .extract({ left, top, width, height })
    .resize(40, 40, { fit: "cover" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const lum = new Float32Array(40 * 40);
  const isBg = new Uint8Array(40 * 40);
  let hasTransparentPixels = false;

  for (let i = 0; i < 1600; i++) {
    const r = data[i * 4] / 255;
    const g = data[i * 4 + 1] / 255;
    const b = data[i * 4 + 2] / 255;
    const a = data[i * 4 + 3] / 255;
    if (a < 0.95) hasTransparentPixels = true;
    lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
  }

  const bgMode =
    photoCfg.bgMode && photoCfg.bgMode !== "auto"
      ? photoCfg.bgMode
      : hasTransparentPixels
        ? "alpha"
        : photoCfg.portraitMask
          ? "ellipse"
          : "flood";

  if (bgMode === "alpha") {
    for (let i = 0; i < 1600; i++) {
      if (data[i * 4 + 3] < 110) {
        isBg[i] = 1;
      }
    }
  } else if (bgMode === "flood") {
    // Flood-fill plain/uniform background starting from outer border pixels
    const cornerR = data[0];
    const cornerG = data[1];
    const cornerB = data[2];
    const isNearBg = (idx) => {
      const dr = data[idx * 4] - cornerR;
      const dg = data[idx * 4 + 1] - cornerG;
      const db = data[idx * 4 + 2] - cornerB;
      return Math.sqrt(dr * dr + dg * dg + db * db) < 42;
    };

    const queue = [];
    for (let x = 0; x < 40; x++) {
      if (isNearBg(x)) { isBg[x] = 1; queue.push(x); }
      const bot = 39 * 40 + x;
      if (isNearBg(bot)) { isBg[bot] = 1; queue.push(bot); }
    }
    for (let y = 1; y < 39; y++) {
      const leftIdx = y * 40;
      const rightIdx = y * 40 + 39;
      if (isNearBg(leftIdx)) { isBg[leftIdx] = 1; queue.push(leftIdx); }
      if (isNearBg(rightIdx)) { isBg[rightIdx] = 1; queue.push(rightIdx); }
    }

    while (queue.length > 0) {
      const cur = queue.pop();
      const cx = cur % 40;
      const cy = Math.floor(cur / 40);
      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx < 39 ? cur + 1 : -1,
        cy > 0 ? cur - 40 : -1,
        cy < 39 ? cur + 40 : -1,
      ];
      for (const n of neighbors) {
        if (n >= 0 && !isBg[n] && isNearBg(n)) {
          isBg[n] = 1;
          queue.push(n);
        }
      }
    }

    // Remove 1px bright anti-aliased fringe where hair/suit meets a light background
    const bgLum = (0.299 * cornerR + 0.587 * cornerG + 0.114 * cornerB) / 255;
    if (bgLum > 0.8) {
      const fringe = [];
      for (let i = 0; i < 1600; i++) {
        if (isBg[i]) continue;
        const cx = i % 40;
        const cy = Math.floor(i / 40);
        const touchesBg =
          (cx > 0 && isBg[i - 1]) ||
          (cx < 39 && isBg[i + 1]) ||
          (cy > 0 && isBg[i - 40]) ||
          (cy < 39 && isBg[i + 40]);
        if (touchesBg && lum[i] > 0.58) {
          fringe.push(i);
        }
      }
      for (const idx of fringe) isBg[idx] = 1;
    }
  } else if (bgMode === "ellipse") {
    for (let y = 0; y < 40; y++) {
      for (let x = 0; x < 40; x++) {
        const idx = y * 40 + x;
        const r = data[idx * 4] / 255;
        const g = data[idx * 4 + 1] / 255;
        const b = data[idx * 4 + 2] / 255;
        const hx = (x - 20.5) / 11.5;
        const hy = (y - 16.5) / 14.5;
        const inHead = hx * hx + hy * hy;
        const sx = (x - 20.5) / 16.5;
        const sy = (y - 38) / 12.5;
        const inShoulders = y >= 27 ? sx * sx + sy * sy : 99;
        const isFoliage = g > r * 1.08 && g > b * 1.08 && inHead > 0.58;
        if (isFoliage || (inHead > 1.05 && inShoulders > 1.0)) {
          isBg[idx] = 1;
        }
      }
    }
  }

  // Compute min/max luminance inside foreground for crisp contrast across 7 shades
  let minL = 1;
  let maxL = 0;
  for (let i = 0; i < 1600; i++) {
    if (!isBg[i]) {
      if (lum[i] < minL) minL = lum[i];
      if (lum[i] > maxL) maxL = lum[i];
    }
  }
  const span = Math.max(0.15, maxL - minL);

  const grid = new Array(1600);
  for (let i = 0; i < 1600; i++) {
    if (isBg[i]) {
      grid[i] = 0;
    } else {
      const norm = Math.max(0, Math.min(1, (lum[i] - minL) / span));
      const adjusted = Math.pow(norm, 0.92);
      grid[i] = Math.max(1, Math.min(7, Math.floor(adjusted * 6.99) + 1));
    }
  }
  return grid;
}

function getPortraitPalette(mode, theme) {
  // 0 = empty background square, 1..7 = 7 shades of accent (flipped light vs dark)
  if (mode === "dark") {
    return [
      theme.squares[0],
      "#360A0D",
      "#5A0D12",
      "#861016",
      "#B51219",
      "#E1141A",
      "#F15855",
      "#F9A8A1",
    ];
  }
  // Light mode: dark hair/features map to deep crimson, bright highlights to soft blush
  return [
    theme.squares[0],
    "#6B060A",
    "#9A0B10",
    "#C81016",
    "#E1141A",
    "#EC625A",
    "#F59B92",
    "#FAD3CD",
  ];
}

function wrapSvg({ width, height, mode, theme, fontCss, extraCss, body, title }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <style>
${fontCss}
    svg {
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
      shape-rendering: geometricPrecision;
    }
    .t-primary { fill: ${theme.text}; }
    .t-secondary { fill: ${theme.secondary}; }
    .t-accent { fill: ${theme.accent || theme.squares[3]}; }
    .card-bg { fill: ${theme.card}; stroke: ${theme.border}; stroke-width: 1.5; }
    .sq-pop {
      transform-box: fill-box;
      transform-origin: center;
      animation: sq-loop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite both;
    }
    .fade-in {
      animation: fade-loop 12s ease-out infinite both;
    }
    @keyframes sq-loop {
      0% { opacity: 0; transform: scale(0.35); }
      3.5% { opacity: 1; transform: scale(1); }
      79% { opacity: 1; transform: scale(1); }
      83% { opacity: 0; transform: scale(0.35); }
      100% { opacity: 0; transform: scale(0.35); }
    }
    @keyframes fade-loop {
      0% { opacity: 0; transform: translateY(4px); }
      4% { opacity: 1; transform: translateY(0); }
      79% { opacity: 1; transform: translateY(0); }
      83% { opacity: 0; transform: translateY(2px); }
      100% { opacity: 0; transform: translateY(2px); }
    }
${extraCss || ""}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
      }
      .sq-pop, .fade-in, .name-lit, .streak-hi, .bar-sq, .tower-sq, .tile-flip, .graph-line, .push-done {
        opacity: 1 !important;
        transform: none !important;
        stroke-dashoffset: 0 !important;
      }
    }
  </style>
  <rect class="card-bg" x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14"/>
  ${body}
</svg>
`;
}

function cardHeaderMarkup(x, y, label, rightText, theme, badge = null, rightX = 1244) {
  const badgeMarkup = badge
    ? `<g transform="translate(${rightX - 96}, ${y - 13})">
        <rect x="0" y="0" width="96" height="20" rx="4" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
        <text x="48" y="13.5" text-anchor="middle" font-size="10.5" font-weight="700" class="t-secondary">${esc(badge)}</text>
      </g>`
    : "";
  const accent = theme.accentBright || theme.squares[3];
  return `
    <rect x="${x}" y="${y - 10}" width="10" height="10" rx="2.5" fill="${accent}"/>
    <text x="${x + 18}" y="${y}" font-size="13.5" font-weight="700" class="t-primary">${esc(label)}</text>
    <text x="${x + 18 + label.length * 9 + 14}" y="${y}" font-size="12.5" class="t-secondary">${esc(rightText)}</text>
    ${badgeMarkup}
    <line x1="${x}" y1="${y + 16}" x2="${rightX}" y2="${y + 16}" stroke="${theme.border}" stroke-width="1"/>
  `;
}

async function renderHeaderCard(config, portraitData, mode, theme, fontSubsetter) {
  const width = 1280;
  const hasPortrait = Boolean(portraitData);
  const height = hasPortrait ? 420 : 390;
  const palette = getPortraitPalette(mode, theme);

  // Left: optional avatar image or 40x40 pixel grid
  const pX = 36;
  const pY = 30;
  const portraitRects = [];
  let extraDefs = `<defs>
      <radialGradient id="hdr-glow" cx="${hasPortrait ? "18%" : "50%"} " cy="35%" r="60%">
        <stop offset="0%" stop-color="${theme.accent || theme.squares[3]}" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="${theme.accent || theme.squares[3]}" stop-opacity="0"/>
      </radialGradient>
    </defs>`;

  if (portraitData?.kind === "image") {
    const randBg = seededRand(9001);
    const bgCols = 16;
    const bgPitch = 22.5;
    const bgSq = 18.5;
    for (let r = 0; r < bgCols; r++) {
      for (let c = 0; c < bgCols; c++) {
        const roll = randBg();
        const lvl = roll > 0.9 ? 2 : roll > 0.72 ? 1 : 0;
        const delay = ((c + r) * 0.015).toFixed(3);
        portraitRects.push(
          `<rect class="sq-pop" style="animation-delay:${delay}s" x="${(pX + 2 + c * bgPitch).toFixed(1)}" y="${(pY + 2 + r * bgPitch).toFixed(1)}" width="${bgSq}" height="${bgSq}" rx="4" fill="${theme.squares[lvl]}" opacity="0.72"/>`
        );
      }
    }
    extraDefs = `<defs>
      <clipPath id="avatar-clip"><rect x="${pX}" y="${pY}" width="360" height="360" rx="14"/></clipPath>
      <radialGradient id="hdr-glow" cx="18%" cy="35%" r="55%">
        <stop offset="0%" stop-color="${theme.accent || theme.squares[3]}" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="${theme.accent || theme.squares[3]}" stop-opacity="0"/>
      </radialGradient>
    </defs>`;
    portraitRects.push(
      `<image class="fade-in" style="animation-delay:0.2s" href="${portraitData.uri}" x="${pX}" y="${pY}" width="360" height="360" preserveAspectRatio="xMidYMid meet" clip-path="url(#avatar-clip)"/>`,
      `<rect x="${pX}" y="${pY}" width="360" height="360" rx="14" fill="none" stroke="${theme.border}" stroke-width="1.5"/>`
    );
  } else if (portraitData?.kind === "pixel") {
    const pPitch = 9;
    const pSize = 7.6;
    for (let r = 0; r < 40; r++) {
      for (let c = 0; c < 40; c++) {
        const level = portraitData.grid[r * 40 + c];
        const fill = palette[level];
        const delay = ((c * 0.02 + r * 0.014)).toFixed(3);
        portraitRects.push(
          `<rect class="sq-pop" style="animation-delay:${delay}s" x="${pX + c * pPitch}" y="${pY + r * pPitch}" width="${pSize}" height="${pSize}" rx="1.8" fill="${fill}"/>`
        );
      }
    }
  }

  // Right (or full width when no avatar): 5x7 pixel font name on a contribution grid
  const shortName = (config.shortName || config.username).toUpperCase().slice(0, 8);
  const colsPerChar = 5;
  const gapCols = 1;
  const padCols = hasPortrait ? 2 : 5;
  const textCols = shortName.length * colsPerChar + Math.max(0, shortName.length - 1) * gapCols;
  const gridCols = textCols + padCols * 2;
  const gridRows = 11; // 2 top + 7 glyph + 2 bottom

  const gridAreaX = hasPortrait ? 434 : 36;
  const gridAreaW = hasPortrait ? 810 : 1208;
  const pitch = Math.min(hasPortrait ? 16 : 21, Math.floor(gridAreaW / gridCols));
  const sqSize = Math.max(10, pitch - (hasPortrait ? 3 : 4));
  const startX = gridAreaX + Math.round((gridAreaW - gridCols * pitch) / 2);
  const startY = hasPortrait ? 44 : 36;

  const rand = seededRand(1337);
  const nameMask = Array.from({ length: gridRows }, () => Array(gridCols).fill(-1));
  for (let i = 0; i < shortName.length; i++) {
    const ch = PIXEL_FONT_5X7[shortName[i]] || PIXEL_FONT_5X7[" "];
    const baseCol = padCols + i * (colsPerChar + gapCols);
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (ch[r][c] === "1") {
          nameMask[r + 2][baseCol + c] = i;
        }
      }
    }
  }

  const litFill = mode === "dark" ? theme.squares[4] : theme.squares[3];
  const sweepFill = mode === "dark" ? "#FFFFFF" : theme.squares[4];
  const nameRects = [];

  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      const x = startX + c * pitch;
      const y = startY + r * pitch;
      const bgLevel = rand() > 0.78 ? 1 : 0;
      const bgFill = theme.squares[bgLevel];
      const bgDelay = (c * 0.018 + r * 0.025).toFixed(3);

      // Base contribution square
      nameRects.push(
        `<rect class="sq-pop" style="animation-delay:${bgDelay}s" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.8" fill="${bgFill}"/>`
      );

      const charIdx = nameMask[r][c];
      if (charIdx >= 0) {
        // Name square lights up left-to-right, switching violet -> acid lime cleanly on letter boundary
        const colRatio = c / Math.max(1, gridCols - 1);
        const litDelay = (0.35 + colRatio * 1.15 + r * 0.015).toFixed(3);
        const sweepDelay = (1.6 + colRatio * 1.2).toFixed(3);
        const splitAt = Math.ceil(shortName.length / 2);
        const letterColor = charIdx >= splitAt ? theme.squares[4] : theme.squares[3];
        nameRects.push(
          `<rect class="name-lit" style="animation-delay:${litDelay}s" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.8" fill="${letterColor || litFill}"/>`,
          `<rect class="name-sweep" style="animation-delay:${sweepDelay}s" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.8" fill="${sweepFill}"/>`
        );
      }
    }
  }

  const textY = startY + gridRows * pitch + 56;
  const roleText = config.role;
  const locText = config.location;
  const statusText = config.status || "ONLINE · SHIPPING";
  const fontCss = await fontSubsetter.cssFor(roleText + locText + config.username + statusText);

  const extraCss = `
    .name-lit {
      transform-box: fill-box;
      transform-origin: center;
      animation: name-lit-loop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite both;
    }
    .name-sweep {
      opacity: 0;
      animation: name-sweep-loop 12s ease-in-out infinite both;
    }
    @keyframes name-lit-loop {
      0% { opacity: 0; transform: scale(0.45); }
      4% { opacity: 1; transform: scale(1); }
      79% { opacity: 1; transform: scale(1); }
      83% { opacity: 0; transform: scale(0.45); }
      100% { opacity: 0; transform: scale(0.45); }
    }
    @keyframes name-sweep-loop {
      0%, 16% { opacity: 0; }
      22% { opacity: 0.65; }
      30%, 100% { opacity: 0; }
    }
    @media (prefers-reduced-motion: reduce) {
      .name-sweep { opacity: 0 !important; }
    }
  `;

  const statusW = Math.max(150, statusText.length * 7.4 + 34);
  const body = `
    ${extraDefs}
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14" fill="url(#hdr-glow)"/>
    ${portraitRects.join("\n    ")}
    ${nameRects.join("\n    ")}
    <text x="${startX}" y="${textY}" font-size="21" font-weight="700" class="t-primary fade-in" style="animation-delay:0.65s">${esc(roleText)}</text>
    <g class="fade-in" style="animation-delay:0.85s">
      <rect x="${startX}" y="${textY + 24}" width="10" height="10" rx="2.5" fill="${theme.accentBright || theme.squares[4]}"/>
      <text x="${startX + 18}" y="${textY + 34}" font-size="15.5" class="t-secondary">${esc(locText)}</text>
      <text x="${(startX + 18 + locText.length * 9.4 + 8).toFixed(1)}" y="${textY + 34}" font-size="15.5" class="t-secondary">· @${esc(config.username)}</text>
      <g transform="translate(${1244 - statusW}, ${textY + 17})">
        <rect x="0" y="0" width="${statusW}" height="24" rx="6" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
        <rect x="10" y="8" width="8" height="8" rx="2" fill="${theme.accentBright || theme.squares[4]}"/>
        <text x="26" y="16" font-size="11" font-weight="700" class="t-primary">${esc(statusText)}</text>
      </g>
    </g>
  `;

  return wrapSvg({
    width,
    height,
    mode,
    theme,
    fontCss,
    extraCss,
    title: `${config.shortName} GitHub Profile Header`,
    body,
  });
}

async function renderAboutCard(config, mode, theme, fontSubsetter) {
  const width = 1280;
  const commits = config.about;
  const rowH = 44;
  const topY = 82;
  const height = topY + commits.length * rowH + 26;
  const lineX = 48;
  const lineStartY = topY + 6;
  const lineEndY = topY + (commits.length - 1) * rowH + 6;
  const lineLen = Math.max(10, lineEndY - lineStartY);

  let chars = "about git log --graph (HEAD -> main)";
  const rowsMarkup = [];

  commits.forEach((item, i) => {
    const y = topY + i * rowH;
    const hash = shortHash(`${item.message}|${item.date}|${i}`);
    const isHead = i === 0;
    const delay = (0.15 + i * 0.28).toFixed(2);
    const branchMarkup = isHead ? "(HEAD -> main) " : "";
    const msgX = isHead ? 148 + branchMarkup.length * 8.1 + 4 : 154;
    chars += hash + branchMarkup + item.message + item.date;

    rowsMarkup.push(`
      <g class="fade-in" style="animation-delay:${delay}s">
        <rect x="${lineX - 6}" y="${y}" width="12" height="12" rx="3" fill="${isHead ? (theme.accentBright || theme.squares[4]) : (theme.accent || theme.squares[3])}" stroke="${theme.card}" stroke-width="2"/>
        <text x="74" y="${y + 10.5}" font-size="13.5" font-weight="700" fill="${theme.accent || theme.squares[3]}">${esc(hash)}</text>
        ${isHead ? `<text x="148" y="${y + 10.5}" font-size="13.5" font-weight="700" fill="${theme.accentBright || theme.squares[4]}">${esc(branchMarkup)}</text>` : ""}
        <text x="${msgX.toFixed(1)}" y="${y + 10.5}" font-size="14" class="t-primary">${esc(item.message)}</text>
        <text x="1244" y="${y + 10.5}" text-anchor="end" font-size="13" class="t-secondary">${esc(item.date)}</text>
      </g>
    `);
  });

  const fontCss = await fontSubsetter.cssFor(chars);
  const extraCss = `
    .graph-line {
      stroke-dasharray: ${lineLen};
      stroke-dashoffset: 0;
      animation: draw-line 12s ease-out infinite both;
    }
    @keyframes draw-line {
      0% { stroke-dashoffset: ${lineLen}; opacity: 0.2; }
      14% { stroke-dashoffset: 0; opacity: 1; }
      79% { stroke-dashoffset: 0; opacity: 1; }
      83% { stroke-dashoffset: ${lineLen}; opacity: 0; }
      100% { stroke-dashoffset: ${lineLen}; opacity: 0; }
    }
  `;

  const body = `
    ${cardHeaderMarkup(36, 40, "about", "git log --graph", theme)}
    <line class="graph-line" x1="${lineX}" y1="${lineStartY}" x2="${lineX}" y2="${lineEndY}" stroke="${theme.squares[2]}" stroke-width="2.5" stroke-linecap="round"/>
    ${rowsMarkup.join("\n")}
  `;

  return wrapSvg({
    width,
    height,
    mode,
    theme,
    fontCss,
    extraCss,
    title: "About Git Log",
    body,
  });
}

async function renderStackCard(config, mode, theme, fontSubsetter) {
  const width = 1280;
  const tools = config.stack.slice(0, 16);
  const cols = 8;
  const rows = Math.ceil(tools.length / cols);
  const tileW = 140;
  const tileH = 104;
  const gapX = 12;
  const gapY = 12;
  const startX = Math.round((width - (cols * tileW + (cols - 1) * gapX)) / 2);
  const startY = 76;
  const height = startY + rows * tileH + (rows - 1) * gapY + 28;

  const cmd = `ls ~/stack | wc -l  ${tools.length}`;
  let chars = `stack ${cmd}`;
  const tiles = [];

  tools.forEach((tool, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = startX + c * (tileW + gapX);
    const y = startY + r * (tileH + gapY);
    const delay = (0.08 + idx * 0.085).toFixed(3);
    const icon = resolveBrandIcon(tool.icon, mode, theme);
    chars += tool.name;

    tiles.push(`
      <g class="tile-flip" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
        ${renderIconSvg(icon, x + (tileW - 36) / 2, y + 18, 36)}
        <text x="${x + tileW / 2}" y="${y + 82}" text-anchor="middle" font-size="12.5" font-weight="700" class="t-primary">${esc(tool.name)}</text>
      </g>
    `);
  });

  const fontCss = await fontSubsetter.cssFor(chars);
  const extraCss = `
    .tile-flip {
      transform-box: fill-box;
      transform-origin: center;
      animation: tile-flip-loop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite both;
    }
    @keyframes tile-flip-loop {
      0% { opacity: 0; transform: scaleX(0.15) scaleY(0.85); }
      4.5% { opacity: 1; transform: scaleX(1) scaleY(1); }
      79% { opacity: 1; transform: scaleX(1) scaleY(1); }
      83% { opacity: 0; transform: scaleX(0.15) scaleY(0.85); }
      100% { opacity: 0; transform: scaleX(0.15) scaleY(0.85); }
    }
  `;

  const body = `
    ${cardHeaderMarkup(36, 40, "stack", cmd, theme)}
    ${tiles.join("\n")}
  `;

  return wrapSvg({
    width,
    height,
    mode,
    theme,
    fontCss,
    extraCss,
    title: "Tech Stack",
    body,
  });
}

async function renderStatsCard(data, mode, theme, fontSubsetter) {
  const width = 630;
  const height = 360;
  const badge = data.isSample ? "Sample data" : null;
  const sub = `github wrapped · ${data.followers} followers`;

  const metrics = [
    { label: "Commits", value: data.stats.commits },
    { label: "PRs", value: data.stats.prs },
    { label: "Issues", value: data.stats.issues },
    { label: "Stars", value: data.stats.stars },
    { label: "Repos", value: data.stats.repos },
  ];

  const maxBlocks = 10;
  const blockSize = 16;
  const blockGap = 4;
  const pitch = blockSize + blockGap;
  const baseLineY = 298;
  const colSpacing = 108;
  const startX = 64;

  let chars = `stats ${sub} ${badge || ""}`;
  const towers = [];

  metrics.forEach((m, colIdx) => {
    const cx = startX + colIdx * colSpacing;
    const val = Math.max(0, m.value || 0);
    // Log scale so small counts (e.g. 1-5) remain clearly visible alongside hundreds
    const blocks =
      val === 0
        ? 0
        : Math.max(1, Math.min(maxBlocks, Math.round((Math.log10(val + 1) / Math.log10(1000)) * maxBlocks)));

    const valStr = val.toLocaleString("en-US");
    chars += m.label + valStr;

    // Subtle base tick underneath each tower column
    towers.push(
      `<line x1="${cx}" y1="${baseLineY}" x2="${cx + blockSize * 2.2}" y2="${baseLineY}" stroke="${theme.border}" stroke-width="1.5"/>`
    );

    // Filled dropping blocks
    for (let b = 0; b < blocks; b++) {
      const by = baseLineY - (b + 1) * pitch;
      const ratio = b / Math.max(1, maxBlocks - 1);
      const shadeIdx = ratio > 0.7 ? 4 : ratio > 0.4 ? 3 : ratio > 0.15 ? 2 : 1;
      const delay = (0.1 + colIdx * 0.14 + b * 0.075).toFixed(3);
      towers.push(
        `<rect class="tower-sq" style="animation-delay:${delay}s" x="${cx}" y="${by}" width="${blockSize * 2.2}" height="${blockSize}" rx="3.5" fill="${theme.squares[shadeIdx]}"/>`
      );
    }

    const topY = baseLineY - blocks * pitch - 10;
    const numDelay = (0.15 + colIdx * 0.14 + blocks * 0.075).toFixed(3);
    towers.push(`
      <text class="fade-in t-primary" style="animation-delay:${numDelay}s" x="${cx + (blockSize * 2.2) / 2}" y="${topY}" text-anchor="middle" font-size="14.5" font-weight="700">${esc(valStr)}</text>
      <text x="${cx + (blockSize * 2.2) / 2}" y="${baseLineY + 24}" text-anchor="middle" font-size="12.5" class="t-secondary">${esc(m.label)}</text>
    `);
  });

  const fontCss = await fontSubsetter.cssFor(chars);
  const extraCss = `
    .tower-sq {
      animation: tower-drop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite both;
    }
    @keyframes tower-drop {
      0% { opacity: 0; transform: translateY(-22px); }
      4% { opacity: 1; transform: translateY(0); }
      79% { opacity: 1; transform: translateY(0); }
      83% { opacity: 0; transform: translateY(8px); }
      100% { opacity: 0; transform: translateY(8px); }
    }
  `;

  const body = `
    ${cardHeaderMarkup(30, 40, "stats", sub, theme, badge, 600)}
    ${towers.join("\n")}
  `;

  return wrapSvg({
    width,
    height,
    mode,
    theme,
    fontCss,
    extraCss,
    title: "GitHub Stats",
    body,
  });
}

function allocate100Squares(languages) {
  const top = languages.slice(0, 4);
  const restPercent = languages.slice(4).reduce((s, l) => s + l.percent, 0);
  const buckets = [...top.map((l) => ({ name: l.name, pct: l.percent }))];
  if (restPercent > 0.5) {
    buckets.push({ name: "Other", pct: restPercent });
  }
  const total = buckets.reduce((s, b) => s + b.pct, 0) || 1;
  const normalized = buckets.map((b) => ({
    name: b.name,
    exact: (b.pct / total) * 100,
  }));
  const floored = normalized.map((b) => ({
    name: b.name,
    count: Math.floor(b.exact),
    rem: b.exact - Math.floor(b.exact),
  }));
  let remaining = 100 - floored.reduce((s, b) => s + b.count, 0);
  const byRem = [...floored].sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < remaining; i++) {
    byRem[i % byRem.length].count += 1;
  }
  return floored.filter((b) => b.count > 0);
}

async function renderLanguagesCard(data, mode, theme, fontSubsetter) {
  const width = 630;
  const height = 360;
  const badge = data.isSample ? "Sample data" : null;
  const buckets = allocate100Squares(data.languages);

  // Distinct high-contrast Gen-Z cyber palette
  const langColors =
    mode === "dark"
      ? ["#BEF264", "#A855F7", "#38BDF8", "#6D28D9", "#64748B"]
      : ["#7C3AED", "#65A30D", "#0284C7", "#A78BFA", "#64748B"];

  const gridX = 40;
  const gridY = 84;
  const sq = 20;
  const gap = 4;
  const pitch = sq + gap;

  const flatColors = [];
  buckets.forEach((b, idx) => {
    const color = langColors[idx % langColors.length];
    for (let k = 0; k < b.count; k++) {
      flatColors.push(color);
    }
  });
  while (flatColors.length < 100) flatColors.push(theme.squares[0]);

  const rects = [];
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gridX + c * pitch;
    const y = gridY + r * pitch;
    const delay = (0.05 + i * 0.015).toFixed(3);
    rects.push(
      `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.5" fill="${theme.squares[0]}" opacity="0.5"/>`,
      `<rect class="sq-pop" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.5" fill="${flatColors[i]}"/>`
    );
  }

  let chars = `languages code dna · 10x10 ${badge || ""}`;
  const legend = [];
  const legX = 320;
  const legStartY = 104;
  buckets.forEach((b, idx) => {
    const color = langColors[idx % langColors.length];
    const y = legStartY + idx * 42;
    const pctText = `${b.count}%`;
    chars += b.name + pctText;
    legend.push(`
      <g class="fade-in" style="animation-delay:${(0.25 + idx * 0.14).toFixed(2)}s">
        <rect x="${legX}" y="${y}" width="14" height="14" rx="3.5" fill="${color}"/>
        <text x="${legX + 24}" y="${y + 12}" font-size="14" font-weight="700" class="t-primary">${esc(b.name)}</text>
        <text x="590" y="${y + 12}" text-anchor="end" font-size="14" class="t-secondary">${esc(pctText)}</text>
      </g>
    `);
  });

  const fontCss = await fontSubsetter.cssFor(chars);
  const body = `
    ${cardHeaderMarkup(30, 40, "languages", "code dna · 10x10", theme, badge, 600)}
    ${rects.join("\n")}
    ${legend.join("\n")}
  `;

  return wrapSvg({
    width,
    height,
    mode,
    theme,
    fontCss,
    extraCss: "",
    title: "Top Languages",
    body,
  });
}

async function renderStreakCard(data, mode, theme, fontSubsetter) {
  const width = 1280;
  const height = 280;
  const badge = data.isSample ? "Sample data" : null;
  const { weeks, totalContributions, longestStreak, currentStreak } = data.calendar;

  const graphX = 36;
  const graphY = 82;
  const sq = 13.5;
  const gap = 3.5;
  const pitch = sq + gap;

  const flatDays = weeks.flat();
  const longestStart = longestStreak.start;
  const longestEnd = longestStreak.end;

  let longestIdx = 0;
  const squares = [];
  const highlights = [];

  weeks.forEach((days, w) => {
    days.forEach((day, d) => {
      const x = graphX + w * pitch;
      const y = graphY + d * pitch;
      const baseDelay = (0.04 + w * 0.022 + d * 0.012).toFixed(3);
      const fill = theme.squares[day.level] || theme.squares[0];
      squares.push(
        `<rect class="sq-pop" style="animation-delay:${baseDelay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.8" fill="${fill}"/>`
      );

      if (longestStart && longestEnd && day.date >= longestStart && day.date <= longestEnd) {
        // Longest streak lights up one day at a time after the graph finishes building
        const streakDelay = (1.35 + longestIdx * 0.055).toFixed(3);
        const hiFill = mode === "dark" ? "#FFFFFF" : "#1E0B0C";
        highlights.push(
          `<rect class="streak-hi" style="animation-delay:${streakDelay}s" x="${x - 0.5}" y="${y - 0.5}" width="${sq + 1}" height="${sq + 1}" rx="3" fill="${theme.squares[4]}" stroke="${hiFill}" stroke-width="1.3"/>`
        );
        longestIdx += 1;
      }
    });
  });

  const firstDate = flatDays[0]?.date;
  const lastDate = flatDays[flatDays.length - 1]?.date;
  const yearRange = formatDateRange(firstDate, lastDate);
  const curRange = formatDateRange(currentStreak.start, currentStreak.end);
  const longRange = formatDateRange(longestStreak.start, longestStreak.end);

  const statsX = 964;
  const summary = [
    {
      label: "Total Contributions",
      value: totalContributions.toLocaleString("en-US"),
      dates: yearRange,
      delay: "0.55",
    },
    {
      label: "Current Streak",
      value: `${currentStreak.count} ${currentStreak.count === 1 ? "day" : "days"}`,
      dates: curRange,
      delay: "0.75",
    },
    {
      label: "Longest Streak",
      value: `${longestStreak.count} ${longestStreak.count === 1 ? "day" : "days"}`,
      dates: longRange,
      delay: "0.95",
    },
  ];

  let chars = `contributions 365d grind · longest streak ${badge || ""}`;
  const summaryMarkup = summary.map((item, idx) => {
    const sy = 80 + idx * 62;
    chars += item.label + item.value + item.dates;
    return `
      <g class="fade-in" style="animation-delay:${item.delay}s">
        <text x="${statsX}" y="${sy + 14}" font-size="11.5" font-weight="700" class="t-secondary">${esc(item.label.toUpperCase())}</text>
        <text x="${statsX}" y="${sy + 35}" font-size="20" font-weight="700" class="t-primary">${esc(item.value)}</text>
        <text x="${statsX}" y="${sy + 50}" font-size="11.5" class="t-secondary">${esc(item.dates)}</text>
      </g>
    `;
  });

  const fontCss = await fontSubsetter.cssFor(chars);
  const extraCss = `
    .streak-hi {
      transform-box: fill-box;
      transform-origin: center;
      animation: streak-loop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite both;
    }
    @keyframes streak-loop {
      0% { opacity: 0; transform: scale(0.5); }
      3.5% { opacity: 1; transform: scale(1.1); }
      7% { opacity: 1; transform: scale(1); }
      79% { opacity: 1; transform: scale(1); }
      83% { opacity: 0; transform: scale(0.5); }
      100% { opacity: 0; transform: scale(0.5); }
    }
  `;

  const body = `
    ${cardHeaderMarkup(36, 40, "contributions", "365d grind · longest streak", theme, badge)}
    ${squares.join("\n")}
    ${highlights.join("\n")}
    <line x1="944" y1="74" x2="944" y2="252" stroke="${theme.border}" stroke-width="1"/>
    ${summaryMarkup.join("\n")}
  `;

  return wrapSvg({
    width,
    height,
    mode,
    theme,
    fontCss,
    extraCss,
    title: "Contribution Graph and Streaks",
    body,
  });
}

async function renderProjectsHeadingCard(config, mode, theme, fontSubsetter) {
  const width = 1280;
  const height = 64;
  const cmd = `things i shipped · ${config.projects.length}`;
  const fontCss = await fontSubsetter.cssFor(`projects ${cmd}`);
  const body = `
    <rect x="36" y="27" width="10" height="10" rx="2.5" fill="${theme.accentBright || theme.squares[4]}" class="sq-pop"/>
    <text x="54" y="37" font-size="14" font-weight="700" class="t-primary fade-in">projects</text>
    <text x="140" y="37" font-size="13" class="t-secondary fade-in" style="animation-delay:0.1s">${esc(cmd)}</text>
    <g transform="translate(1154, 24)">
      ${[0, 1, 2, 3]
        .map(
          (i) =>
            `<rect class="sq-pop" style="animation-delay:${(0.15 + i * 0.08).toFixed(2)}s" x="${i * 22}" y="0" width="14" height="14" rx="3" fill="${theme.squares[i + 1]}"/>`
        )
        .join("")}
    </g>
  `;
  return wrapSvg({
    width,
    height,
    mode,
    theme,
    fontCss,
    extraCss: "",
    title: "Projects Heading",
    body,
  });
}

async function renderProjectCard(project, index, mode, theme, fontSubsetter) {
  const width = 630;
  const height = 220;
  const lines = wrapText(project.description, 64, 2);
  const langColor =
    project.language === "TypeScript"
      ? mode === "dark"
        ? "#38BDF8"
        : "#0284C7"
      : theme.accentBright || theme.squares[4];

  const tags = (project.tags || []).slice(0, 3);
  let chars = project.name + "↗" + lines.join("") + project.language + tags.join("");

  // Small 3x3 pixel accent grid in top-right
  const miniSquares = [];
  const rand = seededRand(100 + index * 37);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const lvl = Math.floor(rand() * 4) + 1;
      const delay = (0.08 + (r + c) * 0.07).toFixed(2);
      miniSquares.push(
        `<rect class="sq-pop" style="animation-delay:${delay}s" x="${556 + c * 14}" y="${28 + r * 14}" width="10" height="10" rx="2.5" fill="${theme.squares[lvl]}"/>`
      );
    }
  }

  // Tags aligned on bottom-right
  let tagCursor = 598;
  const tagNodes = [];
  for (let i = tags.length - 1; i >= 0; i--) {
    const t = tags[i];
    const w = Math.max(46, t.length * 8 + 20);
    tagCursor -= w;
    tagNodes.push(`
      <g class="fade-in" style="animation-delay:${(0.35 + i * 0.08).toFixed(2)}s">
        <rect x="${tagCursor}" y="160" width="${w}" height="26" rx="6" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
        <text x="${tagCursor + w / 2}" y="177" text-anchor="middle" font-size="11.5" font-weight="700" class="t-secondary">${esc(t)}</text>
      </g>
    `);
    tagCursor -= 8;
  }

  const fontCss = await fontSubsetter.cssFor(chars);
  const repoIcon = resolveBrandIcon("repo", mode, theme);

  const body = `
    ${miniSquares.join("\n")}
    <g class="fade-in" style="animation-delay:0.1s">
      ${renderIconSvg(repoIcon, 30, 30, 22)}
      <text x="62" y="47" font-size="18" font-weight="700" class="t-primary">${esc(project.name)}</text>
    </g>
    <g class="fade-in" style="animation-delay:0.2s">
      ${lines
        .map(
          (line, idx) =>
            `<text x="30" y="${94 + idx * 24}" font-size="13.5" class="t-secondary">${esc(line)}</text>`
        )
        .join("\n")}
    </g>
    <line x1="30" y1="146" x2="600" y2="146" stroke="${theme.border}" stroke-width="1"/>
    <g class="fade-in" style="animation-delay:0.3s">
      <rect x="30" y="167" width="11" height="11" rx="2.5" fill="${langColor}"/>
      <text x="49" y="177" font-size="13" font-weight="700" class="t-primary">${esc(project.language)}</text>
    </g>
    ${tagNodes.join("\n")}
  `;

  return wrapSvg({
    width,
    height,
    mode,
    theme,
    fontCss,
    extraCss: "",
    title: `${project.name} Repository Card`,
    body,
  });
}

async function renderLinkCard(link, index, mode, theme, fontSubsetter) {
  const width = 305;
  const height = 84;
  const icon = resolveBrandIcon(link.icon, mode, theme);
  const chars = link.label + (link.handle || "");
  const fontCss = await fontSubsetter.cssFor(chars);

  const cornerSquares = [0, 1, 2].map((i) => {
    const delay = (0.1 + index * 0.1 + i * 0.08).toFixed(2);
    return `<rect class="sq-pop" style="animation-delay:${delay}s" x="${248 + i * 13}" y="18" width="9" height="9" rx="2" fill="${theme.squares[i + 2]}"/>`;
  });

  const body = `
    <g class="fade-in" style="animation-delay:${(0.1 + index * 0.1).toFixed(2)}s">
      <rect x="18" y="18" width="48" height="48" rx="10" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
      ${renderIconSvg(icon, 29, 29, 26)}
      <text x="80" y="38" font-size="15" font-weight="700" class="t-primary">${esc(link.label)}</text>
      <text x="80" y="58" font-size="12" class="t-secondary">${esc(link.handle || "")}</text>
    </g>
    ${cornerSquares.join("\n")}
  `;

  return wrapSvg({
    width,
    height,
    mode,
    theme,
    fontCss,
    extraCss: "",
    title: `${link.label} Link Button`,
    body,
  });
}

async function renderFooterCard(mode, theme, fontSubsetter) {
  const width = 1280;
  const height = 104;
  const leftText = "git push origin main";
  const rightText = "Everything up-to-date";
  const fontCss = await fontSubsetter.cssFor(leftText + rightText);

  const barCount = 34;
  const barX = 280;
  const pitch = 22;
  const sq = 16;
  const barSquares = [];

  for (let i = 0; i < barCount; i++) {
    const shadeIdx = Math.min(4, Math.floor((i / barCount) * 4) + 1);
    const delay = (0.2 + i * 0.045).toFixed(3);
    barSquares.push(
      `<rect x="${barX + i * pitch}" y="44" width="${sq}" height="${sq}" rx="3.5" fill="${theme.squares[0]}"/>`,
      `<rect class="bar-sq" style="animation-delay:${delay}s" x="${barX + i * pitch}" y="44" width="${sq}" height="${sq}" rx="3.5" fill="${theme.squares[shadeIdx]}"/>`
    );
  }

  const extraCss = `
    .bar-sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: sq-loop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite both;
    }
    .push-done {
      animation: fade-loop 12s ease-out infinite both;
    }
  `;

  const body = `
    <rect x="36" y="47" width="10" height="10" rx="2.5" fill="${theme.squares[3]}"/>
    <text x="56" y="57" font-size="14.5" font-weight="700" class="t-primary">${esc(leftText)}</text>
    ${barSquares.join("\n")}
    <text x="1244" y="57" text-anchor="end" font-size="14.5" font-weight="700" fill="${theme.squares[mode === "dark" ? 4 : 3]}" class="push-done" style="animation-delay:1.65s">${esc(rightText)}</text>
  `;

  return wrapSvg({
    width,
    height,
    mode,
    theme,
    fontCss,
    extraCss,
    title: "Git Push Footer",
    body,
  });
}

function buildReadme(config) {
  const picture = (name, alt, width) => `<picture>
    <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg" />
    <img src="profile/cards/${name}-dark.svg" alt="${esc(alt)}" width="${width}" />
  </picture>`;

  const linkedPicture = (name, alt, url, width) =>
    `<a href="${esc(url)}">\n  ${picture(name, alt, width)}\n</a>`;

  return `<p align="center">
  ${picture("header", `${config.shortName} animated pixel portrait and contribution header`, "100%")}
</p>

<p align="center">
  ${picture("about", "About me git log graph", "100%")}
</p>

<p align="center">
  ${picture("stack", "Tech stack tiles", "100%")}
</p>

<p align="center">
  ${picture("stats", "GitHub stats towers", "49%")}
  ${picture("languages", "Top languages 10x10 grid", "49%")}
</p>

<p align="center">
  ${picture("streak", "GitHub contribution graph and streaks", "100%")}
</p>

<p align="center">
  ${picture("projects-heading", "Featured projects heading", "100%")}
</p>

<p align="center">
  ${linkedPicture("project-0", `${config.projects[0].name} project card`, config.projects[0].url, "49%")}
  ${linkedPicture("project-1", `${config.projects[1].name} project card`, config.projects[1].url, "49%")}
</p>

<p align="center">
  ${linkedPicture("project-2", `${config.projects[2].name} project card`, config.projects[2].url, "49%")}
  ${linkedPicture("project-3", `${config.projects[3].name} project card`, config.projects[3].url, "49%")}
</p>

<p align="center">
  ${config.links
    .map((link, idx) =>
      linkedPicture(`link-${idx}`, `${link.label} profile link`, link.url, "23%")
    )
    .join("\n  ")}
</p>

<p align="center">
  ${picture("footer", "git push origin main footer", "100%")}
</p>
`;
}

async function main() {
  const [configRaw, buf400, buf700] = await Promise.all([
    readFile(CONFIG_PATH, "utf8"),
    readFile(FONT_400_PATH),
    readFile(FONT_700_PATH),
  ]);
  const config = JSON.parse(configRaw);
  const fontSubsetter = new FontSubsetter(buf400, buf700);

  let data;
  if (existsSync(DATA_PATH)) {
    data = JSON.parse(await readFile(DATA_PATH, "utf8"));
    data.isSample = false;
    console.log(`Loaded real GitHub data from ${path.relative(ROOT, DATA_PATH)}`);
  } else {
    data = buildSampleData(config.username);
    console.log("No profile/data/github.json found; rendering with Sample data labels.");
  }

  let portraitData = null;
  if (config.photo?.path && config.photo?.mode !== "none") {
    portraitData =
      config.photo.mode === "image"
        ? { kind: "image", uri: await extractDirectAvatarUri(config.photo) }
        : { kind: "pixel", grid: await extractPortraitGrid(config.photo) };
  }

  await rm(CARDS_DIR, { recursive: true, force: true });
  await mkdir(CARDS_DIR, { recursive: true });

  const outputs = [];
  for (const mode of ["light", "dark"]) {
    const theme = config.theme[mode];
    outputs.push(
      [`header-${mode}.svg`, await renderHeaderCard(config, portraitData, mode, theme, fontSubsetter)],
      [`about-${mode}.svg`, await renderAboutCard(config, mode, theme, fontSubsetter)],
      [`stack-${mode}.svg`, await renderStackCard(config, mode, theme, fontSubsetter)],
      [`stats-${mode}.svg`, await renderStatsCard(data, mode, theme, fontSubsetter)],
      [`languages-${mode}.svg`, await renderLanguagesCard(data, mode, theme, fontSubsetter)],
      [`streak-${mode}.svg`, await renderStreakCard(data, mode, theme, fontSubsetter)],
      [`projects-heading-${mode}.svg`, await renderProjectsHeadingCard(config, mode, theme, fontSubsetter)],
      [`footer-${mode}.svg`, await renderFooterCard(mode, theme, fontSubsetter)]
    );

    for (let i = 0; i < config.projects.length; i++) {
      outputs.push([
        `project-${i}-${mode}.svg`,
        await renderProjectCard(config.projects[i], i, mode, theme, fontSubsetter),
      ]);
    }

    for (let i = 0; i < config.links.length; i++) {
      outputs.push([
        `link-${i}-${mode}.svg`,
        await renderLinkCard(config.links[i], i, mode, theme, fontSubsetter),
      ]);
    }
  }

  await Promise.all(
    outputs.map(([name, svg]) => writeFile(path.join(CARDS_DIR, name), svg, "utf8"))
  );

  await writeFile(README_PATH, buildReadme(config), "utf8");
  console.log(`Rendered ${outputs.length} SVG cards to profile/cards/ and updated README.md.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
