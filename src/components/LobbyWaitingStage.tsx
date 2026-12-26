import React, { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { LogOut, Check } from "lucide-react";
import KahotiLogo from "./KahotiLogo";
import { sfx } from "../soundManager";

interface LobbyWaitingStageProps {
  lang?: "nl" | "en";
  isConnecting?: boolean;
  playerName?: string;
  playerAvatarUrl?: string;
  isVerified?: boolean;
  pinCode?: string;
  quizTitle?: string;
  onExit?: () => void;
}

interface StarParticle {
  x: number;
  y: number;
  speed: number;
  phase: number;
  ice: boolean;
}

interface SparkBurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  ice: boolean;
}

interface RisingCrystalShard {
  x: number;
  y: number;
  vy: number;
  size: number;
  alpha: number;
}

// Ordered 4x4 Bayer dithering matrix for crisp retro-studio shading
const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function seeded(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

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
  while (guard++ < 1000) {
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

// Draw crisp pixel quiz shapes (triangle, diamond, circle, square) orbiting in pixel space
function drawPixelGlyphShape(
  ctx: CanvasRenderingContext2D,
  kind: 0 | 1 | 2 | 3,
  cx: number,
  cy: number,
  color: string
) {
  const x = Math.round(cx);
  const y = Math.round(cy);
  ctx.fillStyle = color;

  if (kind === 0) {
    // Pixel Triangle
    ctx.fillRect(x, y - 3, 1, 1);
    ctx.fillRect(x - 1, y - 2, 3, 1);
    ctx.fillRect(x - 2, y - 1, 5, 1);
    ctx.fillRect(x - 3, y, 7, 2);
  } else if (kind === 1) {
    // Pixel Diamond
    ctx.fillRect(x, y - 3, 1, 7);
    ctx.fillRect(x - 1, y - 2, 3, 5);
    ctx.fillRect(x - 2, y - 1, 5, 3);
    ctx.fillRect(x - 3, y, 7, 1);
  } else if (kind === 2) {
    // Pixel Circle
    ctx.fillRect(x - 1, y - 3, 3, 7);
    ctx.fillRect(x - 2, y - 2, 5, 5);
    ctx.fillRect(x - 3, y - 1, 7, 3);
  } else {
    // Pixel Square
    ctx.fillRect(x - 2, y - 2, 5, 5);
    ctx.fillStyle = "#060916";
    ctx.fillRect(x - 1, y - 1, 3, 3);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  }
}

export default function LobbyWaitingStage({
  lang = "nl",
  isConnecting = false,
  playerName,
  playerAvatarUrl,
  isVerified = false,
  pinCode,
  quizTitle,
  onExit,
}: LobbyWaitingStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sparksRef = useRef<SparkBurstParticle[]>([]);
  const pxScaleRef = useRef(4);
  const [tipIndex, setTipIndex] = useState(0);

  const tips =
    lang === "nl"
      ? [
          "Sneller antwoorden levert meer bonuspunten op",
          "Meerdere goede antwoorden bouwen een streak op",
          "Houd het hoofdscherm van de host goed in de gaten",
          "Tik op de arena voor ijsvonken terwijl je wacht",
        ]
      : [
          "Faster answers earn higher speed bonuses",
          "Consecutive right answers build your streak multiplier",
          "Keep your eyes on the host screen for the countdown",
          "Tap anywhere on the arena for ice sparks while you wait",
        ];

  // Rotate concise tip cleanly every 4.6 seconds
  useEffect(() => {
    const id = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % tips.length);
    }, 4600);
    return () => clearInterval(id);
  }, [tips.length]);

  const spawnBurstAtClientPoint = useCallback((clientX: number, clientY: number, withClickSound = false) => {
    const scale = pxScaleRef.current || 4;
    const px = clientX / scale;
    const py = clientY / scale;
    const count = 16;

    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 28 + Math.random() * 68;
      sparksRef.current.push({
        x: px,
        y: py,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 16,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.35,
        ice: i % 3 !== 2,
      });
    }

    if (sparksRef.current.length > 140) {
      sparksRef.current.splice(0, sparksRef.current.length - 140);
    }

    if (withClickSound) {
      sfx.playSelectAnswer();
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let viewW = window.innerWidth;
    let viewH = window.innerHeight;
    let pxScale = viewW < 640 ? 3 : viewW < 1100 ? 4 : 5;
    pxScaleRef.current = pxScale;
    let pw = Math.max(160, Math.round(viewW / pxScale));
    let ph = Math.max(140, Math.round(viewH / pxScale));

    let stars: StarParticle[] = [];
    let shards: RisingCrystalShard[] = [];
    let mountainOffsets: number[] = [];
    const skyBuffer = document.createElement("canvas");
    let lastResizeW = viewW;
    let lastResizeH = viewH;

    const rebuildScene = () => {
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      pxScale = viewW < 640 ? 3 : viewW < 1100 ? 4 : 5;
      pxScaleRef.current = pxScale;
      pw = Math.max(160, Math.round(viewW / pxScale));
      ph = Math.max(140, Math.round(viewH / pxScale));

      canvas.width = pw;
      canvas.height = ph;
      ctx.imageSmoothingEnabled = false;

      const horizonY = Math.floor(ph * 0.57);
      const band1 = Math.floor(ph * 0.24);
      const band2 = Math.floor(ph * 0.44);

      // Bake static Bayer-dithered sky once so each frame is 1 single drawImage
      skyBuffer.width = pw;
      skyBuffer.height = ph;
      const sctx = skyBuffer.getContext("2d");
      if (sctx) {
        sctx.imageSmoothingEnabled = false;
        sctx.fillStyle = "#050814";
        sctx.fillRect(0, 0, pw, band1);
        sctx.fillStyle = "#091026";
        sctx.fillRect(0, band1, pw, band2 - band1);
        sctx.fillStyle = "#101b3d";
        sctx.fillRect(0, band2, pw, horizonY - band2);

        sctx.fillStyle = "#091026";
        for (let y = band1 - 5; y < band1 + 5; y++) {
          const thresh = ((y - (band1 - 5)) / 10) * 16;
          for (let x = 0; x < pw; x++) {
            if (BAYER_4X4[y & 3][x & 3] < thresh) {
              sctx.fillRect(x, y, 1, 1);
            }
          }
        }
        sctx.fillStyle = "#101b3d";
        for (let y = band2 - 5; y < band2 + 5; y++) {
          const thresh = ((y - (band2 - 5)) / 10) * 16;
          for (let x = 0; x < pw; x++) {
            if (BAYER_4X4[y & 3][x & 3] < thresh) {
              sctx.fillRect(x, y, 1, 1);
            }
          }
        }
        sctx.fillStyle = "#060b1c";
        sctx.fillRect(0, horizonY, pw, ph - horizonY);
      }

      stars = Array.from({ length: 58 }, (_, i) => ({
        x: Math.floor(seeded(i * 19) * pw),
        y: Math.floor(seeded(i * 37) * horizonY),
        speed: 1.5 + seeded(i * 41) * 3.5,
        phase: seeded(i * 53) * Math.PI * 2,
        ice: seeded(i * 23) > 0.35,
      }));

      shards = Array.from({ length: 18 }, (_, i) => ({
        x: Math.floor(seeded(i * 61) * pw),
        y: horizonY + Math.floor(seeded(i * 71) * (ph - horizonY)),
        vy: 8 + seeded(i * 83) * 14,
        size: seeded(i * 47) > 0.55 ? 2 : 1,
        alpha: 0.25 + seeded(i * 29) * 0.45,
      }));

      // Procedural jagged crystal mountain ridge heights
      mountainOffsets = Array.from({ length: 24 }, (_, i) =>
        Math.floor(4 + seeded(i * 17 + 3) * 16 + (i % 3 === 0 ? 7 : 0))
      );
    };

    const handleResize = () => {
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      // Ignore small height-only jitter from iOS Safari / Android address bar animations
      if (Math.abs(nw - lastResizeW) <= 1 && Math.abs(nh - lastResizeH) <= 80) return;
      lastResizeW = nw;
      lastResizeH = nh;
      rebuildScene();
    };

    rebuildScene();
    window.addEventListener("resize", handleResize);

    let rafId: number | null = null;
    let lastTime = performance.now();
    const startTime = lastTime;

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const elapsed = prefersReduced ? 1200 : now - startTime;
      const sec = elapsed / 1000;

      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, pw, ph);

      const horizonY = Math.floor(ph * 0.57);

      // 1. Pre-baked Dark Indigo Bayer-Dithered Sky + Floor (1 drawImage instead of thousands of fillRects)
      ctx.drawImage(skyBuffer, 0, 0);

      // 2. Twinkling Ice Stars in Sky
      for (const st of stars) {
        const driftX = prefersReduced ? st.x : (st.x + sec * st.speed * 0.35) % pw;
        const tw = 0.45 + 0.55 * Math.sin(sec * 2.2 + st.phase);
        ctx.fillStyle = st.ice
          ? `rgba(186, 230, 253, ${0.75 * tw})`
          : `rgba(129, 140, 248, ${0.65 * tw})`;
        ctx.fillRect(Math.floor(driftX), Math.floor(st.y), 1, 1);
      }

      // 3. Distant Pixel Ice-Peak Skyline scrolling subtly in parallax
      const ridgeCount = mountainOffsets.length;
      const ridgeStep = Math.ceil(pw / (ridgeCount - 4));
      const parallaxShift = prefersReduced ? 0 : (sec * 4.5) % ridgeStep;

      ctx.fillStyle = "#0c1636";
      ctx.beginPath();
      ctx.moveTo(-ridgeStep, horizonY);
      for (let i = 0; i <= ridgeCount; i++) {
        const rx = i * ridgeStep - parallaxShift;
        const ry = horizonY - mountainOffsets[i % ridgeCount];
        ctx.lineTo(rx, ry);
      }
      ctx.lineTo(pw + ridgeStep, horizonY);
      ctx.closePath();
      ctx.fill();

      // Icy cyan crisp 1px rim highlight along mountain peaks
      for (let i = 0; i < ridgeCount; i++) {
        const x0 = i * ridgeStep - parallaxShift;
        const y0 = horizonY - mountainOffsets[i % ridgeCount];
        const x1 = (i + 1) * ridgeStep - parallaxShift;
        const y1 = horizonY - mountainOffsets[(i + 1) % ridgeCount];
        if (x1 < 0 || x0 > pw) continue;
        plotPixelLine(ctx, x0, y0, x1, y1, "#38bdf8", 1);
      }

      // 4. Stepped Ice Radar / Beacon Pulse behind center pedestal
      const centerX = Math.floor(pw / 2);
      const centerY = Math.floor(ph * 0.44);
      const radarCycle = (sec * 0.34) % 1;
      for (let rIdx = 0; rIdx < 2; rIdx++) {
        const p = (radarCycle + rIdx * 0.5) % 1;
        const radius = Math.round(14 + p * Math.min(pw, ph) * 0.36);
        const alpha = (1 - p) * 0.38;
        ctx.strokeStyle = `rgba(125, 211, 252, ${alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Orbiting Pixel Quiz Glyphs (Triangle, Diamond, Circle, Square) around pedestal
      const orbitRx = Math.min(pw * 0.34, 62);
      const orbitRy = Math.min(ph * 0.16, 22);
      const glyphColors = ["#fb7185", "#7dd3fc", "#fcd34d", "#6ee7b7"];
      for (let g = 0; g < 4; g++) {
        const ang = (prefersReduced ? 0.4 : sec * 0.65) + (g * Math.PI) / 2;
        const gx = centerX + Math.cos(ang) * orbitRx;
        const gy = centerY - 6 + Math.sin(ang) * orbitRy;
        drawPixelGlyphShape(ctx, g as 0 | 1 | 2 | 3, gx, gy, glyphColors[g]);
      }

      // 5. Scrolling 3D Perspective Pixel Arena Floor (classic arcade vanishing point!)
      const floorH = ph - horizonY;
      const surgeWave = (sec * 0.28) % 1; // periodic ice surge sweeping toward viewer

      // Crisp bright ice horizon bar
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(0, horizonY, pw, 1);

      // Perspective vertical rays fanning out from vanishing point
      const rayCount = 14;
      for (let r = -rayCount; r <= rayCount; r++) {
        const spread = r / rayCount;
        const topX = centerX + spread * (pw * 0.12);
        const botX = centerX + spread * (pw * 1.45);
        plotPixelLine(ctx, topX, horizonY + 1, botX, ph, "#1e2a54", 1);
      }

      // Accelerating horizontal perspective depth lines + traveling Ice Surge wave!
      const hRows = 12;
      const scrollPhase = prefersReduced ? 0 : (sec * 0.72) % 1;
      for (let j = 0; j < hRows; j++) {
        const zLin = (j + scrollPhase) / hRows;
        const zExp = zLin * zLin * zLin; // cubic depth perspective acceleration
        const rowY = Math.round(horizonY + 1 + zExp * (floorH - 2));
        if (rowY >= ph) continue;

        const distFromWave = Math.abs(zLin - surgeWave);
        const onSurge = !prefersReduced && distFromWave < 0.085;
        ctx.fillStyle = onSurge
          ? "#e0f2fe"
          : zLin > 0.55
            ? "#38bdf8"
            : "#1e3a8a";
        ctx.fillRect(0, rowY, pw, 1);
      }

      // 6. Gently rising ambient ice crystal pixels over arena
      if (!prefersReduced) {
        for (const sh of shards) {
          sh.y -= sh.vy * dt;
          if (sh.y < horizonY - 26) {
            sh.y = ph + 4;
            sh.x = Math.floor(Math.random() * pw);
          }
          ctx.fillStyle = `rgba(186, 230, 253, ${sh.alpha})`;
          ctx.fillRect(Math.floor(sh.x), Math.floor(sh.y), sh.size, sh.size);
        }
      }

      // 7. Interactive Pixel Ice-Spark Bursts on tap/click
      const spList = sparksRef.current;
      for (let i = spList.length - 1; i >= 0; i--) {
        const sp = spList[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          spList.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 95 * dt;
        const fade = 1 - sp.life / sp.maxLife;
        ctx.fillStyle = sp.ice
          ? `rgba(224, 242, 254, ${fade})`
          : `rgba(129, 140, 248, ${fade})`;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), fade > 0.45 ? 2 : 1, fade > 0.45 ? 2 : 1);
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(lastTime);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  if (typeof document === "undefined") return null;

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      onClick={(e) => spawnBurstAtClientPoint(e.clientX, e.clientY, false)}
      className="fixed inset-0 h-[100dvh] z-[120] bg-[#050814] text-white flex flex-col justify-between overflow-hidden select-none touch-none"
    >
      {/* Crisp Pixel-Art Perspective Ice Arena Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block pixelated pointer-events-none"
      />

      {/* Subtle Scanline Texture */}
      <div className="absolute inset-0 pixel-scanlines opacity-[0.14] pointer-events-none z-10" />

      {/* Top Clean Studio Broadcast Header (no pill clutter) */}
      <header
        onClick={(e) => e.stopPropagation()}
        className="relative z-30 w-full max-w-6xl mx-auto px-5 sm:px-8 pt-4 sm:pt-6 flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3 min-w-0">
          <KahotiLogo size="sm" theme="dark" />
          {quizTitle && (
            <div className="hidden md:flex items-center gap-2.5 text-xs sm:text-sm text-sky-200/75 min-w-0">
              <span aria-hidden="true" className="text-sky-300/35">
                ·
              </span>
              <span className="truncate max-w-[260px] font-medium">{quizTitle}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4 shrink-0">
          {pinCode && (
            <div className="hidden sm:flex items-center gap-2 font-mono tabular-nums text-xs text-sky-200/85">
              <span className="text-[10px] tracking-[0.18em] text-indigo-300/75 uppercase">
                PIN
              </span>
              <span className="font-bold tracking-wider text-white">{pinCode}</span>
            </div>
          )}

          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="px-4 py-2 min-h-[40px] rounded-full bg-slate-900/90 hover:bg-rose-950/80 border border-sky-300/20 hover:border-rose-400/50 text-slate-200 hover:text-rose-200 text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {lang === "nl" ? "Lobby verlaten" : "Leave lobby"}
              </span>
            </button>
          )}
        </div>
      </header>

      {/* Center Player Arena Pedestal */}
      <main className="relative z-20 flex-1 flex flex-col items-center justify-center px-5 text-center pointer-events-none">
        {/* Interactive Avatar Prism Focal Anchor */}
        <motion.button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            spawnBurstAtClientPoint(e.clientX, e.clientY, true);
          }}
          initial={{ scale: 0.92 }}
          animate={{ scale: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.92 }}
          transition={{ type: "spring", stiffness: 360, damping: 18 }}
          aria-label={lang === "nl" ? "Tik op avatar voor ijsvonken" : "Tap avatar for ice sparks"}
          className="pointer-events-auto relative mb-6 w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 rounded-3xl"
        >
          {/* Rotating Geometric Hexagonal Ice Frame */}
          <svg
            viewBox="0 0 120 120"
            className="absolute -inset-4 w-[calc(100%+2rem)] h-[calc(100%+2rem)] animate-orbit-slow pointer-events-none opacity-75"
            style={{ animationDuration: "24s" }}
            aria-hidden="true"
          >
            <polygon
              points="60,4 109,32 109,88 60,116 11,88 11,32"
              fill="none"
              stroke="#7dd3fc"
              strokeOpacity="0.55"
              strokeWidth="1.25"
              strokeDasharray="10 6"
            />
          </svg>

          {/* Outer Ice Corner Brackets */}
          <span aria-hidden="true" className="absolute -inset-1 rounded-[1.45rem] border border-sky-300/45 bg-[#0b132e]" />

          {/* Actual Player Avatar */}
          <div className="relative z-10 w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden bg-gradient-to-br from-indigo-900 to-slate-950 border border-sky-200/35 flex items-center justify-center shadow-2xl">
            {playerAvatarUrl ? (
              <img
                src={playerAvatarUrl}
                alt={playerName || "Speler"}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="font-display font-extrabold text-4xl text-sky-200">
                {(playerName || "P").charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          {isVerified && (
            <span
              className="absolute -bottom-1 -right-1 z-20 w-7 h-7 rounded-full bg-sky-400 text-slate-950 border-2 border-[#060916] flex items-center justify-center shadow-md"
              title={lang === "nl" ? "Geverifieerde speler" : "Verified player"}
            >
              <Check className="w-4 h-4 stroke-[3]" />
            </span>
          )}
        </motion.button>

        {/* Player Nickname */}
        <div className="flex flex-col items-center gap-1.5">
          <h1 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-white [text-wrap:balance]">
            {playerName || (lang === "nl" ? "Speler" : "Player")}
          </h1>

          {/* Expanding crisp ice hairline divider */}
          <div
            className="w-32 sm:w-44 h-px my-2"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, #7dd3fc 50%, transparent 100%)",
            }}
          />

          {/* Equalizer + Clear Waiting Status */}
          <div className="inline-flex items-center gap-3 text-sm sm:text-base font-semibold text-sky-100">
            <div className="flex items-end gap-[3px] h-4 shrink-0" aria-hidden="true">
              <span
                className="animate-eq-bar w-[3px] h-full bg-indigo-400"
                style={{ animationDelay: "0s" }}
              />
              <span
                className="animate-eq-bar w-[3px] h-full bg-sky-300"
                style={{ animationDelay: "0.2s" }}
              />
              <span
                className="animate-eq-bar w-[3px] h-full bg-indigo-300"
                style={{ animationDelay: "0.4s" }}
              />
              <span
                className="animate-eq-bar w-[3px] h-full bg-sky-200"
                style={{ animationDelay: "0.14s" }}
              />
            </div>

            <span>
              {isConnecting
                ? lang === "nl"
                  ? "Verbinden met de lobby..."
                  : "Joining the lobby..."
                : lang === "nl"
                  ? "Wachten tot de host start..."
                  : "Waiting for the host to start..."}
            </span>
          </div>
        </div>
      </main>

      {/* Bottom Minimal Tip & Mobile PIN Readout */}
      <footer className="relative z-20 w-full max-w-3xl mx-auto px-5 pb-6 sm:pb-8 flex flex-col items-center gap-2 text-center pointer-events-none">
        <div className="min-h-[1.5rem] flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.p
              key={tipIndex}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="text-xs sm:text-sm font-medium text-sky-200/75"
            >
              {tips[tipIndex]}
            </motion.p>
          </AnimatePresence>
        </div>

        {pinCode && (
          <p className="sm:hidden font-mono tabular-nums text-xs text-indigo-300/80 tracking-wider">
            PIN {pinCode}
          </p>
        )}
      </footer>
    </motion.div>,
    document.body
  );
}
