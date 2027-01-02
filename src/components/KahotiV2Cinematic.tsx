import React, { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { SkipForward } from "lucide-react";
import { KahotiMark } from "./KahotiLogo";

type CinematicAct = "legacy" | "melt" | "freeze" | "shatter" | "reveal";

interface KahotiV2CinematicProps {
  lang?: "nl" | "en";
  onFinish: () => void;
}

interface Droplet {
  x: number;
  y: number;
  vy: number;
  len: number;
  w: number;
  spawnAt: number;
  splashAt: number | null;
  splashX: number;
}

interface SplashParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface PixelCrystalBranch {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  depth: number;
  startP: number;
  endP: number;
}

interface FractureVein {
  pts: Array<{ x: number; y: number }>;
  startP: number;
  endP: number;
  thick: number;
}

interface PixelShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  size: number;
  flip: number;
  vFlip: number;
  alpha: number;
  variant: 0 | 1 | 2;
}

interface StarMote {
  x: number;
  y: number;
  vy: number;
  phase: number;
  bright: boolean;
}

// Hand-crafted 5x7 pixel font for crisp zero-antialias legacy KAHOTI-REP + V2 reveal
const PIXEL_GLYPHS: Record<string, string[]> = {
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  "-": ["00000", "00000", "00000", "11110", "00000", "00000", "00000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
};

// Classic 4x4 Bayer ordered dithering threshold matrix (0..15)
const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

// 17.5-second unhurried studio timeline (in ms)
const T = {
  legacyInEnd: 1400,
  legacyHeatStart: 2100,
  legacyEnd: 3000,
  meltEnd: 7400,
  freezeWaveEnd: 8600,
  freezeHoldEnd: 10800,
  crackEnd: 11700,
  shatterEnd: 12750,
  prismBuildEnd: 14150,
  fadeStart: 16900,
  totalEnd: 17550,
};

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

function easeInCubic(t: number): number {
  return t * t * t;
}

function seeded(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

// Bresenham integer pixel line plotter for crisp zero-blur lines
function plotPixelLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  thickness: number = 1
) {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = -Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx + dy;

  ctx.fillStyle = color;
  const half = Math.floor(thickness / 2);
  let guard = 0;
  while (guard++ < 1200) {
    ctx.fillRect(ix0 - half, iy0 - half, thickness, thickness);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      ix0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      iy0 += sy;
    }
  }
}

// Build crisp pixel-art legacy "KAHOTI-REP" badge + bitmap letters at exact 1px grid
function buildPixelLegacySprite(compact: boolean): {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
} {
  const pxSize = compact ? 2 : 3; // size of one glyph pixel
  const badgeSize = compact ? 18 : 26;
  const word = "KAHOTI-REP";
  const letterW = 5 * pxSize;
  const letterH = 7 * pxSize;
  const letterGap = compact ? 2 : 3;
  const wordW = word.length * letterW + (word.length - 1) * letterGap;
  const gapBadge = compact ? 6 : 10;

  const w = badgeSize + gapBadge + wordW + 4;
  const h = Math.max(badgeSize, letterH) + 6;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return { canvas: c, w, h };

  ctx.imageSmoothingEnabled = false;
  const bx = 1;
  const by = Math.floor((h - badgeSize) / 2);

  // Dark pixel border around classic badge
  ctx.fillStyle = "#090d1a";
  ctx.fillRect(bx + 2, by, badgeSize - 4, badgeSize);
  ctx.fillRect(bx, by + 2, badgeSize, badgeSize - 4);
  ctx.fillRect(bx + 1, by + 1, badgeSize - 2, badgeSize - 2);

  // Classic indigo badge body
  ctx.fillStyle = "#4f46e5";
  ctx.fillRect(bx + 1, by + 1, badgeSize - 2, badgeSize - 2);
  // Top highlight & bottom shade
  ctx.fillStyle = "#818cf8";
  ctx.fillRect(bx + 2, by + 1, badgeSize - 4, 2);
  ctx.fillStyle = "#312e81";
  ctx.fillRect(bx + 2, by + badgeSize - 3, badgeSize - 4, 2);

  // Crisp pixel controller inside badge
  const gx = bx + Math.floor(badgeSize * 0.22);
  const gy = by + Math.floor(badgeSize * 0.34);
  const gw = Math.floor(badgeSize * 0.56);
  const gh = Math.floor(badgeSize * 0.34);
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(gx + 1, gy, gw - 2, gh);
  ctx.fillRect(gx, gy + 1, gw, gh - 2);
  ctx.fillStyle = "#312e81";
  // D-pad
  ctx.fillRect(gx + 2, gy + Math.floor(gh / 2), 4, 1);
  ctx.fillRect(gx + 3, gy + Math.floor(gh / 2) - 1, 1, 3);
  // Action buttons
  ctx.fillRect(gx + gw - 5, gy + 2, 2, 2);
  ctx.fillRect(gx + gw - 3, gy + gh - 4, 2, 2);

  // Wordmark in crisp bitmap pixels
  const wxStart = bx + badgeSize + gapBadge;
  const wyStart = Math.floor((h - letterH) / 2);

  for (let li = 0; li < word.length; li++) {
    const ch = word[li];
    const glyph = PIXEL_GLYPHS[ch];
    if (!glyph) continue;
    const ox = wxStart + li * (letterW + letterGap);

    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row][col] !== "1") continue;
        const px = ox + col * pxSize;
        const py = wyStart + row * pxSize;
        // 1px dark drop shadow
        ctx.fillStyle = "#090d1a";
        ctx.fillRect(px + 1, py + 1, pxSize, pxSize);
        // Subtle 16-bit top-to-bottom pixel shading per row
        ctx.fillStyle =
          row <= 1 ? "#f8fafc" : row <= 4 ? "#e2e8f0" : "#94a3b8";
        ctx.fillRect(px, py, pxSize, pxSize);
      }
    }
  }

  return { canvas: c, w, h };
}

function buildCrystalBranches(pw: number, ph: number): PixelCrystalBranch[] {
  const list: PixelCrystalBranch[] = [];
  const grow = (
    x: number,
    y: number,
    ang: number,
    len: number,
    depth: number,
    startP: number,
    s: number
  ) => {
    const x2 = x + Math.cos(ang) * len;
    const y2 = y + Math.sin(ang) * len;
    const endP = Math.min(1, startP + 0.22 + depth * 0.05);
    list.push({ x1: x, y1: y, x2, y2, depth, startP, endP });
    if (depth >= 2 || len < 9) return;
    const count = depth === 0 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const u = 0.35 + (i / count) * 0.55;
      const sx = x + Math.cos(ang) * (len * u);
      const sy = y + Math.sin(ang) * (len * u);
      const side = i % 2 === 0 ? 1 : -1;
      grow(
        sx,
        sy,
        ang + side * (0.48 + seeded(s + i * 19) * 0.3),
        len * (0.5 + seeded(s + i * 31) * 0.16),
        depth + 1,
        startP + u * 0.24,
        s + i * 71 + 7
      );
    }
  };

  const baseLen = Math.min(pw, ph) * 0.42;
  const seeds = [
    { x: 0, y: 0, a: 0.62, l: baseLen, s: 1 },
    { x: 0, y: ph * 0.18, a: 0.25, l: baseLen * 0.72, s: 13 },
    { x: pw, y: 0, a: Math.PI - 0.62, l: baseLen, s: 29 },
    { x: pw, y: ph * 0.18, a: Math.PI - 0.25, l: baseLen * 0.72, s: 41 },
    { x: 0, y: ph, a: -0.62, l: baseLen * 1.1, s: 57 },
    { x: pw, y: ph, a: Math.PI + 0.62, l: baseLen * 1.1, s: 73 },
    { x: pw * 0.24, y: ph, a: -1.18, l: baseLen * 0.7, s: 89 },
    { x: pw * 0.76, y: ph, a: -Math.PI + 1.18, l: baseLen * 0.7, s: 103 },
  ];
  for (const item of seeds) {
    grow(item.x, item.y, item.a, item.l, 0, seeded(item.s) * 0.26, item.s);
  }
  return list;
}

function buildFractures(pw: number, ph: number): FractureVein[] {
  const cx = Math.floor(pw / 2);
  const cy = Math.floor(ph * 0.49);
  const maxR = Math.hypot(pw, ph) * 0.56;
  const veins: FractureVein[] = [];
  const spokes = 10;

  for (let i = 0; i < spokes; i++) {
    let ang = (Math.PI * 2 * i) / spokes + (seeded(i * 17) - 0.5) * 0.3;
    const pts: Array<{ x: number; y: number }> = [{ x: cx, y: cy }];
    let x = cx;
    let y = cy;
    const steps = 6;
    for (let s = 1; s <= steps; s++) {
      const seg = (maxR / steps) * (0.72 + seeded(i * 53 + s * 11) * 0.52);
      ang += (seeded(i * 37 + s * 23) - 0.5) * 0.55;
      x = Math.round(x + Math.cos(ang) * seg);
      y = Math.round(y + Math.sin(ang) * seg);
      pts.push({ x, y });

      if (s === 2 || s === 4) {
        const bAng = ang + (s === 2 ? 0.65 : -0.62);
        const bx = Math.round(x + Math.cos(bAng) * seg * 0.75);
        const by = Math.round(y + Math.sin(bAng) * seg * 0.75);
        veins.push({
          pts: [{ x, y }, { x: bx, y: by }],
          startP: 0.28 + s * 0.1,
          endP: Math.min(1, 0.58 + s * 0.11),
          thick: 1,
        });
      }
    }
    veins.push({
      pts,
      startP: seeded(i * 41) * 0.2,
      endP: 0.66 + seeded(i * 61) * 0.34,
      thick: i % 2 === 0 ? 2 : 1,
    });
  }
  return veins;
}

// Draw pixel-art V2 prism crystal assembling in center of pixel framebuffer
function drawPixelPrismMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  buildProg: number,
  glintProg: number
) {
  const s = scale;
  const pts = [
    { x: cx, y: cy - 24 * s },
    { x: cx + 20 * s, y: cy - 13 * s },
    { x: cx + 20 * s, y: cy + 13 * s },
    { x: cx, y: cy + 24 * s },
    { x: cx - 20 * s, y: cy + 13 * s },
    { x: cx - 20 * s, y: cy - 13 * s },
  ];

  // Fill deep indigo crystal body once outline reaches 45%
  const fillAlpha = clamp01((buildProg - 0.35) / 0.45);
  if (fillAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = fillAlpha;
    ctx.fillStyle = "#101938";
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill();

    // Upper icy light facet
    ctx.fillStyle = "#1e3a5f";
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.lineTo(cx, cy - 4 * s);
    ctx.lineTo(pts[5].x, pts[5].y);
    ctx.closePath();
    ctx.fill();

    // Right indigo facet
    ctx.fillStyle = "#1e1b4b";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4 * s);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.closePath();
    ctx.fill();

    // Crisp pixel "K" crystal glyph inside shield
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(Math.round(cx - 9 * s), Math.round(cy - 10 * s), Math.round(4 * s), Math.round(20 * s));
    plotPixelLine(ctx, cx - 5 * s, cy, cx + 8 * s, cy - 10 * s, "#7dd3fc", Math.max(2, Math.round(3 * s)));
    plotPixelLine(ctx, cx - 5 * s, cy, cx + 8 * s, cy + 10 * s, "#a5b4fc", Math.max(2, Math.round(3 * s)));
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(Math.round(cx - 2 * s), Math.round(cy - 2 * s), Math.round(4 * s), Math.round(4 * s));

    // Pixel glint sweep across crystal
    if (glintProg > 0 && glintProg < 1) {
      const gx = cx - 26 * s + glintProg * 52 * s;
      plotPixelLine(ctx, gx, cy - 22 * s, gx + 10 * s, cy + 22 * s, "rgba(240, 249, 255, 0.7)", Math.max(2, Math.round(3 * s)));
    }
    ctx.restore();
  }

  // Stepped ice-cyan outline drawing itself edge-by-edge
  const totalEdges = pts.length;
  const edgeProg = clamp01(buildProg / 0.65) * totalEdges;
  for (let e = 0; e < totalEdges; e++) {
    const segP = clamp01(edgeProg - e);
    if (segP <= 0) continue;
    const a = pts[e];
    const b = pts[(e + 1) % totalEdges];
    const ex = a.x + (b.x - a.x) * segP;
    const ey = a.y + (b.y - a.y) * segP;
    plotPixelLine(ctx, a.x, a.y, ex, ey, "#7dd3fc", Math.max(1, Math.round(1.5 * s)));
  }
}

export const KahotiV2Cinematic: React.FC<KahotiV2CinematicProps> = ({
  lang = "nl",
  onFinish,
}) => {
  const [act, setAct] = useState<CinematicAct>("legacy");
  const [revealMix, setRevealMix] = useState(0); // 0 -> vector logo hidden, 1 -> crisp vector logo resolved
  const [progress, setProgress] = useState(0);
  const [isFadingOut, setIsFadingOut] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const isAndroid =
    typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);

  const complete = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    onFinishRef.current();
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setAct("legacy");
      const t1 = window.setTimeout(() => setAct("freeze"), 650);
      const t2 = window.setTimeout(() => {
        setAct("reveal");
        setRevealMix(1);
      }, 1350);
      const t3 = window.setTimeout(() => setIsFadingOut(true), 2400);
      const t4 = window.setTimeout(() => complete(), 2850);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
        clearTimeout(t4);
      };
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let viewW = window.innerWidth;
    let viewH = window.innerHeight;
    let pxScale = viewW < 640 ? 3 : viewW < 1100 ? 4 : 5;
    let pw = Math.max(160, Math.round(viewW / pxScale));
    let ph = Math.max(140, Math.round(viewH / pxScale));

    let sprite = buildPixelLegacySprite(viewW < 640);
    const meltBuffer = document.createElement("canvas");
    const meltCtx = meltBuffer.getContext("2d");

    const bgBuffers = {
      legacy: document.createElement("canvas"),
      frost: document.createElement("canvas"),
      v2: document.createElement("canvas"),
    };

    const bakeBgBuffer = (buf: HTMLCanvasElement, bandTop: string, bandMid: string, bandLow: string) => {
      buf.width = pw;
      buf.height = ph;
      const bctx = buf.getContext("2d");
      if (!bctx) return;
      bctx.imageSmoothingEnabled = false;
      const band1Y = Math.floor(ph * 0.42);
      const band2Y = Math.floor(ph * 0.72);
      bctx.fillStyle = bandTop;
      bctx.fillRect(0, 0, pw, band1Y);
      bctx.fillStyle = bandMid;
      bctx.fillRect(0, band1Y, pw, band2Y - band1Y);
      bctx.fillStyle = bandLow;
      bctx.fillRect(0, band2Y, pw, ph - band2Y);

      bctx.fillStyle = bandMid;
      for (let y = band1Y - 6; y < band1Y + 6; y++) {
        const threshold = ((y - (band1Y - 6)) / 12) * 16;
        for (let x = 0; x < pw; x++) {
          if (BAYER_4X4[y & 3][x & 3] < threshold) {
            bctx.fillRect(x, y, 1, 1);
          }
        }
      }
      bctx.fillStyle = bandLow;
      for (let y = band2Y - 6; y < band2Y + 6; y++) {
        const threshold = ((y - (band2Y - 6)) / 12) * 16;
        for (let x = 0; x < pw; x++) {
          if (BAYER_4X4[y & 3][x & 3] < threshold) {
            bctx.fillRect(x, y, 1, 1);
          }
        }
      }
    };

    let colData: Array<{ droop: number; delay: number; stretch: number; drift: number; wobble: number }> = [];
    let crystals: PixelCrystalBranch[] = [];
    let fractures: FractureVein[] = [];
    let droplets: Droplet[] = [];
    let splashes: SplashParticle[] = [];
    let stars: StarMote[] = [];
    let shards: PixelShard[] = [];
    let shardsSpawned = false;
    let lastResizeW = viewW;
    let lastResizeH = viewH;

    const rebuildPixelSpace = () => {
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      pxScale = viewW < 640 ? 3 : viewW < 1100 ? 4 : 5;
      pw = Math.max(160, Math.round(viewW / pxScale));
      ph = Math.max(140, Math.round(viewH / pxScale));

      canvas.width = pw;
      canvas.height = ph;
      ctx.imageSmoothingEnabled = false;

      meltBuffer.width = pw;
      meltBuffer.height = ph;
      if (meltCtx) meltCtx.imageSmoothingEnabled = false;

      bakeBgBuffer(bgBuffers.legacy, "#0e1526", "#151f38", "#0d162c");
      bakeBgBuffer(bgBuffers.frost, "#0a1932", "#0f274a", "#091b36");
      bakeBgBuffer(bgBuffers.v2, "#060916", "#0b122b", "#111b40");

      sprite = buildPixelLegacySprite(viewW < 640);
      const sw = sprite.w;

      colData = Array.from({ length: sw }, (_, i) => {
        const nx = i / sw;
        const wave =
          Math.sin(nx * Math.PI * 5.5 + 0.3) * 0.44 +
          Math.sin(nx * Math.PI * 13.0 + 1.9) * 0.28 +
          Math.cos(nx * Math.PI * 22.0 + 0.8) * 0.16;
        const centerWeight = 1 - Math.pow((nx - 0.5) * 1.7, 2) * 0.35;
        const droop = Math.max(0.08, (0.5 + wave) * centerWeight);
        return {
          droop,
          delay: clamp01(seeded(i * 13) * 0.2 + (1 - droop) * 0.26),
          stretch: 0.85 + droop * 1.9,
          drift: 5 + droop * Math.round(ph * 0.34),
          wobble: seeded(i * 29) * Math.PI * 2,
        };
      });

      crystals = buildCrystalBranches(pw, ph);
      fractures = buildFractures(pw, ph);

      const startX = Math.floor((pw - sprite.w) / 2);
      const startY = Math.floor(ph * 0.43 - sprite.h / 2);
      droplets = Array.from({ length: 30 }, (_, i) => {
        const nx = 0.06 + seeded(i * 31 + 5) * 0.88;
        return {
          x: Math.round(startX + nx * sprite.w),
          y: startY + Math.floor(sprite.h * 0.72) + Math.round(seeded(i * 19) * 8),
          vy: 42 + seeded(i * 23) * 48,
          len: 3 + Math.floor(seeded(i * 11) * 5),
          w: seeded(i * 43) > 0.65 ? 2 : 1,
          spawnAt: T.legacyEnd + 650 + seeded(i * 47) * 3200,
          splashAt: null,
          splashX: 0,
        };
      });

      splashes = [];
      stars = Array.from({ length: 52 }, (_, i) => ({
        x: Math.floor(seeded(i * 17) * pw),
        y: Math.floor(seeded(i * 43) * ph),
        vy: 3 + seeded(i * 29) * 7,
        phase: seeded(i * 53) * Math.PI * 2,
        bright: seeded(i * 61) > 0.6,
      }));
    };

    const handleResize = () => {
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      // Ignore small height-only jitter from iOS Safari / Android address bar animations
      if (Math.abs(nw - lastResizeW) <= 1 && Math.abs(nh - lastResizeH) <= 80) return;
      lastResizeW = nw;
      lastResizeH = nh;
      rebuildPixelSpace();
    };

    rebuildPixelSpace();
    window.addEventListener("resize", handleResize);

    const spawnShards = () => {
      const cx = Math.floor(pw / 2);
      const cy = Math.floor(ph * 0.49);
      const count = 46;
      shards = Array.from({ length: count }, (_, i) => {
        const ang = (Math.PI * 2 * i) / (count * 0.68) + seeded(i * 37) * 0.48;
        const dist = 6 + seeded(i * 19) * (Math.min(pw, ph) * 0.3);
        const speed = 55 + seeded(i * 41) * 145;
        return {
          x: cx + Math.cos(ang) * dist,
          y: cy + Math.sin(ang) * dist * 0.75,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 18 - seeded(i * 13) * 42,
          rot: seeded(i * 53) * Math.PI * 2,
          vRot: (seeded(i * 67) - 0.5) * 6.5,
          size: 4 + Math.floor(seeded(i * 29) * 8),
          flip: seeded(i * 71) * Math.PI,
          vFlip: (seeded(i * 79) - 0.5) * 5.2,
          alpha: 1,
          variant: (i % 3) as 0 | 1 | 2,
        };
      });
    };

    let currentAct: CinematicAct = "legacy";
    let lastRevealMix = -1;
    let lastProgUpdate = 0;
    let fadeTriggered = false;
    let lastTime = performance.now();
    const startTime = lastTime;

    const tick = (now: number) => {
      if (finishedRef.current) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const elapsed = now - startTime;

      if (now - lastProgUpdate >= 45 || elapsed >= T.totalEnd) {
        lastProgUpdate = now;
        setProgress(clamp01(elapsed / T.totalEnd));
      }

      let nextAct: CinematicAct = "reveal";
      if (elapsed < T.legacyEnd) nextAct = "legacy";
      else if (elapsed < T.meltEnd) nextAct = "melt";
      else if (elapsed < T.freezeHoldEnd) nextAct = "freeze";
      else if (elapsed < T.shatterEnd) nextAct = "shatter";
      else nextAct = "reveal";

      if (nextAct !== currentAct) {
        currentAct = nextAct;
        setAct(nextAct);
      }

      if (elapsed >= T.crackEnd && !shardsSpawned) {
        shardsSpawned = true;
        spawnShards();
      }

      // Cross-resolve pixel prism into razor-sharp V2 vector logo
      const nextRevealMix =
        elapsed < T.prismBuildEnd - 350
          ? 0
          : clamp01((elapsed - (T.prismBuildEnd - 350)) / 520);
      if (Math.abs(nextRevealMix - lastRevealMix) > 0.03 || (nextRevealMix === 1 && lastRevealMix !== 1)) {
        lastRevealMix = nextRevealMix;
        setRevealMix(nextRevealMix);
      }

      if (elapsed >= T.fadeStart && !fadeTriggered) {
        fadeTriggered = true;
        setIsFadingOut(true);
      }

      if (elapsed >= T.totalEnd) {
        complete();
        return;
      }

      // ─────────── PIXEL FRAMEBUFFER RENDER ───────────
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, pw, ph);

      const baseX = Math.floor((pw - sprite.w) / 2);
      const baseY = Math.floor(ph * 0.43 - sprite.h / 2);
      const poolY = Math.floor(ph * 0.74);

      const meltProg =
        elapsed <= T.legacyEnd ? 0 : clamp01((elapsed - T.legacyEnd) / (T.meltEnd - T.legacyEnd));
      const freezeWaveProg =
        elapsed <= T.meltEnd ? 0 : clamp01((elapsed - T.meltEnd) / (T.freezeWaveEnd - T.meltEnd));
      const crackProg =
        elapsed <= T.freezeHoldEnd ? 0 : clamp01((elapsed - T.freezeHoldEnd) / (T.crackEnd - T.freezeHoldEnd));

      // Subtle stepped pixel-shake right at ice rupture
      let shakeX = 0;
      let shakeY = 0;
      if (elapsed >= T.crackEnd && elapsed < T.crackEnd + 280) {
        const sp = 1 - (elapsed - T.crackEnd) / 280;
        shakeX = Math.round((Math.sin(elapsed * 0.14) > 0 ? 1 : -1) * 2 * sp);
        shakeY = Math.round((Math.cos(elapsed * 0.19) > 0 ? 1 : -1) * 1.5 * sp);
      }

      ctx.save();
      ctx.translate(shakeX, shakeY);

      // 1. Pre-baked dithered pixel background bands (1 drawImage instead of thousands of fillRects)
      const isDarkV2 = elapsed >= T.crackEnd;
      const isFrostBg = elapsed >= T.meltEnd && elapsed < T.crackEnd;
      const activeBg = isDarkV2 ? bgBuffers.v2 : isFrostBg ? bgBuffers.frost : bgBuffers.legacy;
      ctx.drawImage(activeBg, 0, 0);

      // 2. Crisp pixel horizon floor line during Acts 1-3
      if (!isDarkV2) {
        const lineW = Math.round(pw * 0.76 * easeOutQuart(clamp01(elapsed / 950)));
        const lx = Math.floor((pw - lineW) / 2);
        ctx.fillStyle = freezeWaveProg > 0.2 ? "#bae6fd" : "#334155";
        ctx.fillRect(lx, poolY, lineW, 1);
      }

      // 3. Acts 1–4: Legacy reveal -> Thermal flicker -> Fluid Pixel Melt -> Freeze -> Cracks
      if (!isDarkV2) {
        // Left-to-right crisp pixel wipe reveal during Act 1
        const revealFrac = clamp01((elapsed - 250) / (T.legacyInEnd - 250));
        const visibleCols = Math.floor(sprite.w * easeOutQuart(revealFrac));

        // Subtle heat shimmer sparks beneath letters right before melt starts
        if (elapsed >= T.legacyHeatStart && elapsed < T.meltEnd - 900) {
          const sparkAlpha = clamp01((elapsed - T.legacyHeatStart) / 600);
          for (let s = 0; s < 14; s++) {
            const cycle = ((elapsed * 0.004 + seeded(s * 17) * 10) % 1);
            const sx = Math.floor(baseX + seeded(s * 31 + Math.floor(elapsed / 420)) * sprite.w);
            const sy = Math.floor(baseY + sprite.h - cycle * 12);
            ctx.fillStyle = s % 2 === 0 ? `rgba(129,140,248,${sparkAlpha * (1 - cycle)})` : `rgba(56,189,248,${sparkAlpha * (1 - cycle)})`;
            ctx.fillRect(sx, sy, 1, 1);
          }
        }

        // Column-by-column pixel melt rendered into meltBuffer
        if (meltCtx) {
          meltCtx.clearRect(0, 0, pw, ph);
          const meltEased = easeInOutCubic(meltProg);

          for (let i = 0; i < visibleCols; i++) {
            const c = colData[i];
            const localT = clamp01((meltEased - c.delay * 0.45) / (1 - c.delay * 0.45));
            const easeL = easeInCubic(localT) * 0.55 + easeOutQuart(localT) * 0.45;
            const dy = Math.round(easeL * c.drift);
            const destH = Math.min(poolY - baseY + 2, Math.round(sprite.h * (1 + easeL * (c.stretch - 1))));
            const wobbleX =
              meltProg > 0 && elapsed < T.meltEnd
                ? Math.round(Math.sin(elapsed * 0.004 + c.wobble) * 0.45 * meltProg)
                : 0;

            meltCtx.drawImage(
              sprite.canvas,
              i,
              0,
              1,
              sprite.h,
              baseX + i + wobbleX,
              baseY + Math.round(dy * 0.45),
              1,
              Math.max(sprite.h, destH)
            );
          }

          // Instant glacial ice tint locked onto ONLY the melted pixels
          if (freezeWaveProg > 0) {
            meltCtx.globalCompositeOperation = "source-atop";
            meltCtx.fillStyle = `rgba(125, 211, 252, ${freezeWaveProg * 0.68})`;
            meltCtx.fillRect(0, 0, pw, ph);
            meltCtx.fillStyle = `rgba(240, 249, 255, ${freezeWaveProg * 0.35})`;
            meltCtx.fillRect(0, baseY - 2, pw, Math.ceil(sprite.h * 0.65));
            meltCtx.globalCompositeOperation = "source-over";
          }

          ctx.drawImage(meltBuffer, 0, 0);
        }

        // Falling crisp pixel droplets (SNAP FROZEN motionless at meltEnd!)
        const frozenNow = elapsed >= T.meltEnd;
        for (const d of droplets) {
          if (elapsed < d.spawnAt) continue;
          const tClock = frozenNow ? T.meltEnd : elapsed;
          const ageSec = (tClock - d.spawnAt) / 1000;
          const dropY = Math.round(d.y + 0.5 * 140 * ageSec * ageSec + ageSec * d.vy * 0.28);

          if (dropY >= poolY) {
            if (!frozenNow && d.splashAt === null) {
              d.splashAt = elapsed;
              d.splashX = d.x;
              for (let sp = 0; sp < 4; sp++) {
                splashes.push({
                  x: d.x,
                  y: poolY - 1,
                  vx: (sp < 2 ? -1 : 1) * (14 + seeded(sp * 19 + d.x) * 22),
                  vy: -(18 + seeded(sp * 31 + d.x) * 26),
                  life: 0,
                  maxLife: 0.42,
                });
              }
            }
            continue;
          }

          // Pixel teardrop
          const tailH = Math.max(2, Math.min(d.len, Math.round(d.len * (0.65 + ageSec * 0.5))));
          ctx.fillStyle = freezeWaveProg > 0.15 ? "#bae6fd" : "#818cf8";
          ctx.fillRect(d.x, dropY - tailH, d.w, tailH);
          ctx.fillStyle = freezeWaveProg > 0.15 ? "#f0f9ff" : "#7dd3fc";
          ctx.fillRect(d.x, dropY, Math.max(1, d.w), 2);
        }

        // Splash pixel arcs (freeze still in ice)
        if (!frozenNow) {
          for (let i = splashes.length - 1; i >= 0; i--) {
            const sp = splashes[i];
            sp.life += dt;
            if (sp.life >= sp.maxLife) {
              splashes.splice(i, 1);
              continue;
            }
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            sp.vy += 120 * dt;
          }
        }
        for (const sp of splashes) {
          ctx.fillStyle = freezeWaveProg > 0.15 ? "#e0f2fe" : "#a5b4fc";
          ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 1, 1);
        }

        // Pixel liquid / frozen shelf pool on horizon
        if (meltProg > 0.08) {
          const grow = easeOutQuart(clamp01((meltProg - 0.08) / 0.72));
          const halfW = Math.round(pw * 0.42 * grow);
          const maxDepth = Math.round(5 + grow * 12);
          const rippleClock = frozenNow ? T.meltEnd : elapsed;
          const cx = Math.floor(pw / 2);

          for (let px = cx - halfW; px <= cx + halfW; px++) {
            const u = (px - (cx - halfW)) / Math.max(1, halfW * 2);
            const arch = Math.sin(u * Math.PI);
            const ripple = Math.round(Math.sin(u * 12 + rippleClock * 0.005) * (frozenNow ? 0.6 : 1.1) * arch);
            const colDepth = Math.max(1, Math.round(arch * maxDepth));
            const topY = poolY - 1 - ripple;

            // Main pool fill
            ctx.fillStyle = freezeWaveProg > 0.25 ? "#38bdf8" : "#4338ca";
            ctx.fillRect(px, topY, 1, colDepth);

            // Bayer-dithered deeper reflection at bottom of pool
            for (let py = topY + Math.floor(colDepth * 0.45); py < topY + colDepth; py++) {
              if ((BAYER_4X4[py & 3][px & 3] & 7) < 4) {
                ctx.fillStyle = freezeWaveProg > 0.25 ? "#0c4a6e" : "#1e1b4b";
                ctx.fillRect(px, py, 1, 1);
              }
            }

            // Crisp 1px surface highlight
            ctx.fillStyle = freezeWaveProg > 0.25 ? "#f0f9ff" : "#a5b4fc";
            ctx.fillRect(px, topY, 1, 1);
          }
        }

        // Expanding stepped pixel frost wave + corner crystals (7.4s – 11.7s)
        if (freezeWaveProg > 0) {
          const waveR = Math.round(easeOutQuart(freezeWaveProg) * Math.hypot(pw, ph) * 0.68);
          if (freezeWaveProg < 0.98) {
            ctx.strokeStyle = `rgba(224, 242, 254, ${1 - freezeWaveProg})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(Math.floor(pw / 2), Math.floor(ph * 0.5), waveR, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Crisp corner pixel frost dendrites
          for (const b of crystals) {
            const p = clamp01((freezeWaveProg - b.startP) / (b.endP - b.startP));
            if (p <= 0) continue;
            const ep = easeOutQuart(p);
            const ex = b.x1 + (b.x2 - b.x1) * ep;
            const ey = b.y1 + (b.y2 - b.y1) * ep;
            const col = b.depth === 0 ? "#e0f2fe" : b.depth === 1 ? "#7dd3fc" : "#38bdf8";
            plotPixelLine(ctx, b.x1, b.y1, ex, ey, col, b.depth === 0 ? 2 : 1);
          }

          // Subtle shimmering ice glints during the dead-still frozen hold (8.6s – 10.8s)
          if (elapsed >= T.freezeWaveEnd) {
            for (let g = 0; g < 10; g++) {
              const blink = Math.sin(elapsed * 0.005 + g * 2.1);
              if (blink > 0.55) {
                const gx = Math.floor(pw * (0.1 + seeded(g * 71) * 0.8));
                const gy = Math.floor(ph * (0.14 + seeded(g * 83) * 0.72));
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(gx - 1, gy, 3, 1);
                ctx.fillRect(gx, gy - 1, 1, 3);
              }
            }
          }
        }

        // Jagged white pixel fracture cracks (10.8s – 11.7s)
        if (crackProg > 0) {
          for (const fv of fractures) {
            const cp = clamp01((crackProg - fv.startP) / (fv.endP - fv.startP));
            if (cp <= 0) continue;
            const segs = fv.pts.length - 1;
            const exact = cp * segs;
            const full = Math.floor(exact);
            const frac = exact - full;

            for (let k = 0; k < Math.min(full, segs); k++) {
              plotPixelLine(ctx, fv.pts[k].x, fv.pts[k].y, fv.pts[k + 1].x, fv.pts[k + 1].y, "#f0f9ff", fv.thick);
            }
            if (full < segs) {
              const p0 = fv.pts[full];
              const p1 = fv.pts[full + 1];
              plotPixelLine(
                ctx,
                p0.x,
                p0.y,
                p0.x + (p1.x - p0.x) * frac,
                p0.y + (p1.y - p0.y) * frac,
                "#ffffff",
                fv.thick
              );
            }
          }

          // Tension pixel core diamond
          const coreR = Math.round(easeInCubic(crackProg) * 7);
          if (coreR > 0) {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(Math.floor(pw / 2) - coreR, Math.floor(ph * 0.49) - 1, coreR * 2, 2);
            ctx.fillRect(Math.floor(pw / 2) - 1, Math.floor(ph * 0.49) - coreR, 2, coreR * 2);
          }
        }
      }

      // 4. Gentle pixel stars / frost dust motes
      if (elapsed >= T.meltEnd - 300) {
        const frozenPause = elapsed >= T.freezeWaveEnd && elapsed < T.crackEnd;
        const alphaBase = clamp01((elapsed - (T.meltEnd - 300)) / 900) * 0.65;
        for (const st of stars) {
          if (!frozenPause) {
            st.y += st.vy * dt * (isDarkV2 ? 0.45 : 0.9);
            if (st.y >= ph) st.y = 0;
          }
          const twinkle = 0.55 + 0.45 * Math.sin(elapsed * 0.003 + st.phase);
          ctx.fillStyle = st.bright
            ? `rgba(224, 242, 254, ${alphaBase * twinkle})`
            : `rgba(129, 140, 248, ${alphaBase * 0.7 * twinkle})`;
          ctx.fillRect(Math.round(st.x), Math.round(st.y), 1, 1);
        }
      }

      // 5. Pixel-art V2 prism crystal + big pixel "V2" assembling in center before vector resolve
      if (isDarkV2 && elapsed < T.prismBuildEnd + 220) {
        const buildP = clamp01((elapsed - T.crackEnd - 220) / (T.prismBuildEnd - T.crackEnd - 220));
        const glintP = clamp01((elapsed - (T.prismBuildEnd - 550)) / 650);
        const crystalScale = viewW < 640 ? 0.88 : 1.05;
        const cx = Math.floor(pw / 2);
        const cy = Math.floor(ph * 0.37);
        ctx.save();
        ctx.globalAlpha = 1 - clamp01((elapsed - (T.prismBuildEnd - 300)) / 420);
        drawPixelPrismMark(ctx, cx, cy, crystalScale, buildP, glintP);

        // Big chunky pixel "V2" stepping in right below prism
        const v2Prog = clamp01((buildP - 0.32) / 0.55);
        if (v2Prog > 0) {
          const vPx = viewW < 640 ? 3 : 4;
          const vGap = vPx;
          const vWord = "V2";
          const totalVW = vWord.length * 5 * vPx + vGap;
          const vxStart = Math.floor(cx - totalVW / 2);
          const vyStart = Math.floor(cy + 30 * crystalScale);
          ctx.globalAlpha *= v2Prog;
          for (let li = 0; li < vWord.length; li++) {
            const g = PIXEL_GLYPHS[vWord[li]];
            if (!g) continue;
            const ox = vxStart + li * (5 * vPx + vGap);
            for (let row = 0; row < 7; row++) {
              for (let col = 0; col < 5; col++) {
                if (g[row][col] !== "1") continue;
                const px = ox + col * vPx;
                const py = vyStart + row * vPx;
                ctx.fillStyle = "#060916";
                ctx.fillRect(px + 1, py + 1, vPx, vPx);
                ctx.fillStyle =
                  row <= 1 ? "#f0f9ff" : row <= 4 ? "#7dd3fc" : "#818cf8";
                ctx.fillRect(px, py, vPx, vPx);
              }
            }
          }
        }
        ctx.restore();
      }

      // 6. Crisp beveled pixel shards exploding outward in Act 4 & early Act 5
      if (shardsSpawned) {
        for (const s of shards) {
          if (s.alpha <= 0.03) continue;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.vy += 88 * dt;
          s.vx *= 0.988;
          s.rot += s.vRot * dt;
          s.flip += s.vFlip * dt;
          s.alpha -= dt * 0.44;

          const cosF = Math.cos(s.flip);
          const sz = Math.max(2, Math.round(s.size));
          ctx.save();
          ctx.globalAlpha = clamp01(s.alpha);
          ctx.translate(Math.round(s.x), Math.round(s.y));
          ctx.rotate(s.rot);
          ctx.scale(Math.abs(cosF) * 0.7 + 0.3, 1);

          ctx.fillStyle =
            cosF >= 0
              ? s.variant === 0
                ? "#e0f2fe"
                : s.variant === 1
                  ? "#bae6fd"
                  : "#a5b4fc"
              : s.variant === 0
                ? "#38bdf8"
                : s.variant === 1
                  ? "#1e40af"
                  : "#312e81";
          ctx.beginPath();
          ctx.moveTo(0, -sz);
          ctx.lineTo(sz * 0.75, 0);
          ctx.lineTo(0, sz * 0.85);
          ctx.lineTo(-sz * 0.6, sz * 0.1);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = "rgba(255,255,255,0.75)";
          ctx.fillRect(-1, -Math.floor(sz * 0.65), 2, 2);
          ctx.restore();
        }
      }

      // Brief crisp 2-beat icy flash right on break
      if (elapsed >= T.crackEnd && elapsed < T.crackEnd + 360) {
        const fp = 1 - (elapsed - T.crackEnd) / 360;
        ctx.fillStyle = `rgba(224, 242, 254, ${Math.pow(fp, 2) * 0.82})`;
        ctx.fillRect(0, 0, pw, ph);
      }

      ctx.restore();

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      window.removeEventListener("resize", handleResize);
    };
  }, [complete]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        complete();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [complete]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === "nl" ? "Kahoti V2 introductie" : "Kahoti V2 introduction"}
      className={`fixed inset-0 h-[100dvh] z-[220] bg-[#060916] overflow-hidden select-none touch-none transition-opacity duration-500 ${
        isFadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Crisp Low-Res Pixel Framebuffer Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block pixelated"
      />

      {/* Subtle subtle broadcast scanline texture */}
      <div className="absolute inset-0 pixel-scanlines opacity-[0.16] pointer-events-none z-10" />

      {/* Top widescreen letterbox bar */}
      <div
        className={`absolute top-0 inset-x-0 bg-black border-b border-white/[0.07] z-50 flex items-center justify-end px-4 sm:px-8 pt-[env(safe-area-inset-top)] ${
          isAndroid ? "min-h-[72px] py-2.5" : "h-[7vh] min-h-[64px] sm:min-h-[52px] max-h-[80px] sm:max-h-[68px]"
        }`}
      >
        <button
          type="button"
          onClick={complete}
          className={`relative pointer-events-auto touch-manipulation inline-flex items-center justify-center rounded-full bg-gradient-to-r from-cyan-300 via-sky-300 to-indigo-300 border-2 border-white/90 text-slate-950 font-extrabold tracking-wide cursor-pointer whitespace-nowrap btn-skip-glow active:scale-95 transition-transform ${
            isAndroid
              ? "gap-2.5 px-7 py-3 min-h-[50px] text-base"
              : "gap-2.5 px-6 py-2.5 min-h-[46px] text-sm sm:gap-2 sm:px-4 sm:py-1.5 sm:min-h-[36px] sm:text-xs"
          }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1 rounded-full border-2 border-cyan-300/80 animate-skip-glow"
          />
          <span className="relative z-10">{lang === "nl" ? "Overslaan" : "Skip"}</span>
          <SkipForward className={`relative z-10 ${isAndroid ? "w-5 h-5" : "w-4 h-4 sm:w-3.5 sm:h-3.5"}`} />
        </button>
      </div>

      {/* Minimal grounded caption during Freeze pause */}
      {act === "freeze" && (
        <div className="absolute inset-x-0 bottom-[12vh] flex justify-center pointer-events-none z-20 px-6">
          <span
            style={{ fontFamily: "var(--font-pixel)" }}
            className="text-[10px] sm:text-xs tracking-[0.2em] text-sky-100/90 uppercase pixel-text-shadow animate-cinema-rise"
          >
            {lang === "nl" ? "BEVROREN" : "FROZEN"}
          </span>
        </div>
      )}

      {/* Act 5: Pixel Prism Resolves Into Hero Kahoti + Huge V2 */}
      {act === "reveal" && revealMix > 0.01 && (
        <div
          className="absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center pointer-events-none"
          style={{ opacity: revealMix }}
        >
          <div className="relative overflow-hidden px-6 py-4 flex flex-col items-center">
            <KahotiMark
              className="w-20 h-20 sm:w-24 sm:h-24 mb-4 drop-shadow-[0_12px_28px_rgba(56,189,248,0.22)]"
              idPrefix="kv2-reveal-hero"
            />

            <span className="font-display font-bold text-xl sm:text-3xl tracking-[0.28em] uppercase text-indigo-100/90 pl-[0.28em] mb-1">
              Kahoti
            </span>

            <span
              className="font-display font-extrabold text-[5.5rem] sm:text-[7.5rem] md:text-[9.5rem] leading-[0.88] tracking-tight bg-gradient-to-b from-white via-sky-200 to-indigo-400 bg-clip-text text-transparent select-none"
            >
              V2
            </span>

            {/* Crisp diagonal ice glint sweep across prism + giant V2 */}
            <div
              aria-hidden="true"
              className="animate-kv2-glint absolute inset-y-0 left-0 w-32 pointer-events-none"
              style={{
                background:
                  "linear-gradient(90deg, transparent 0%, rgba(224,242,254,0.22) 38%, rgba(255,255,255,0.65) 50%, rgba(125,211,252,0.24) 62%, transparent 100%)",
              }}
            />
          </div>

          <div
            className="w-40 sm:w-56 h-px mt-3 mb-4 animate-error-bar"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, #7dd3fc 50%, transparent 100%)",
              transformOrigin: "center",
              animationDelay: "0.2s",
            }}
          />

          <p
            className="text-sm sm:text-lg font-display font-semibold tracking-tight text-sky-100/90 animate-cinema-rise"
            style={{ animationDelay: "0.28s" }}
          >
            {lang === "nl" ? "Een nieuw tijdperk." : "A new era."}
          </p>
        </div>
      )}

      {/* Bottom widescreen letterbox bar with subtle progress hairline */}
      <div className="absolute bottom-0 inset-x-0 h-[7vh] min-h-[48px] max-h-[68px] bg-black border-t border-white/[0.07] z-40 flex items-center justify-end px-5 sm:px-8 pb-[env(safe-area-inset-bottom)]">
        {!isAndroid && (
          <span className="hidden sm:inline font-mono text-[11px] text-slate-500 whitespace-nowrap">
            {lang === "nl" ? "Spatie = overslaan" : "Space = skip"}
          </span>
        )}

        {/* Thin crisp progress bar */}
        <div className="absolute top-[-1px] left-0 right-0 h-[2px] bg-white/5 pointer-events-none">
          <div
            className="h-full origin-left"
            style={{
              transform: `scaleX(${progress})`,
              background: "linear-gradient(90deg, #6366f1 0%, #7dd3fc 65%, #f0f9ff 100%)",
            }}
          />
        </div>
      </div>
    </div>,
    document.body
  );
};

export default KahotiV2Cinematic;
