/**
 * Zero-lag GPU-only 8-bit pixel confetti engine.
 * Drop-in replacement for canvas-confetti using Web Animations API
 * on transform + opacity only (no canvas redraw loop, no React re-renders).
 */

export interface PixelConfettiOptions {
  particleCount?: number;
  angle?: number;
  spread?: number;
  startVelocity?: number;
  origin?: { x?: number; y?: number };
  colors?: string[];
  shapes?: string[];
  zIndex?: number;
  scalar?: number;
  ticks?: number;
  gravity?: number;
  decay?: number;
  drift?: number;
  flat?: boolean;
  disableForReducedMotion?: boolean;
}

const DEFAULT_COLORS = [
  "#fbbf24",
  "#fde047",
  "#38bdf8",
  "#34d399",
  "#f472b6",
  "#a78bfa",
  "#fb7185",
  "#ffffff",
];

const MAX_PARTICLES_PER_BURST = 32;
const MAX_ACTIVE_PARTICLES = 72;

let containerEl: HTMLDivElement | null = null;
let activeCount = 0;

function getContainer(zIndex: number): HTMLDivElement | null {
  if (typeof document === "undefined") return null;
  if (!containerEl || !containerEl.isConnected) {
    containerEl = document.createElement("div");
    containerEl.setAttribute("aria-hidden", "true");
    containerEl.style.position = "fixed";
    containerEl.style.inset = "0";
    containerEl.style.width = "100%";
    containerEl.style.height = "100%";
    containerEl.style.pointerEvents = "none";
    containerEl.style.overflow = "hidden";
    containerEl.style.contain = "strict";
    containerEl.style.zIndex = String(zIndex);
    document.body.appendChild(containerEl);
  } else if (zIndex > (Number(containerEl.style.zIndex) || 0)) {
    containerEl.style.zIndex = String(zIndex);
  }
  return containerEl;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

export default function pixelConfetti(options: PixelConfettiOptions = {}): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (options.disableForReducedMotion !== false && prefersReducedMotion()) return;
  if (activeCount >= MAX_ACTIVE_PARTICLES) return;

  const container = getContainer(options.zIndex ?? 99999);
  if (!container) return;

  const requested = Math.max(1, Math.round(options.particleCount ?? 24));
  const remaining = MAX_ACTIVE_PARTICLES - activeCount;
  const count = Math.min(requested, MAX_PARTICLES_PER_BURST, remaining);
  if (count <= 0) return;

  const colors = options.colors && options.colors.length > 0 ? options.colors : DEFAULT_COLORS;
  const angleRad = ((options.angle ?? 90) * Math.PI) / 180;
  const spreadRad = ((options.spread ?? 65) * Math.PI) / 180;
  const startVel = options.startVelocity ?? 34;
  const originX = (options.origin?.x ?? 0.5) * window.innerWidth;
  const originY = (options.origin?.y ?? 0.6) * window.innerHeight;
  const scalar = options.scalar ?? 1;
  const durationBase = Math.max(900, Math.min(2400, (options.ticks ?? 95) * 18));

  const frag = document.createDocumentFragment();

  for (let i = 0; i < count; i++) {
    const el = document.createElement("span");
    const size = Math.round((Math.random() > 0.45 ? 9 : 7) * Math.max(0.7, Math.min(1.4, scalar)));
    const color = colors[i % colors.length];

    el.style.position = "absolute";
    el.style.left = "0";
    el.style.top = "0";
    el.style.width = `${size}px`;
    el.style.height = `${size}px`;
    el.style.backgroundColor = color;
    el.style.border = "1px solid rgba(15,23,42,0.55)";
    el.style.willChange = "transform, opacity";
    el.style.transform = `translate3d(${originX}px, ${originY}px, 0)`;

    const theta = angleRad + (Math.random() - 0.5) * spreadRad;
    const speed = startVel * (0.55 + Math.random() * 0.75);
    const vx = Math.cos(theta) * speed * 9.5;
    const vy = -Math.sin(theta) * speed * 9.5;
    const peakX = originX + vx * 0.62;
    const peakY = originY + vy * 0.68;
    const endX = originX + vx * 1.15 + (Math.random() - 0.5) * 60;
    const endY = Math.max(originY + 260, window.innerHeight + 48);
    const rot1 = Math.round((Math.random() - 0.5) * 320);
    const rot2 = rot1 + Math.round((Math.random() > 0.5 ? 1 : -1) * (240 + Math.random() * 240));
    const duration = Math.round(durationBase * (0.8 + Math.random() * 0.45));
    const delay = Math.round(Math.random() * 140);

    frag.appendChild(el);
    activeCount++;

    if (typeof el.animate === "function") {
      const anim = el.animate(
        [
          {
            transform: `translate3d(${originX}px, ${originY}px, 0) rotate(0deg) scale(1)`,
            opacity: 1,
            offset: 0,
          },
          {
            transform: `translate3d(${peakX}px, ${peakY}px, 0) rotate(${rot1}deg) scale(1.05)`,
            opacity: 1,
            offset: 0.36,
          },
          {
            transform: `translate3d(${endX}px, ${endY}px, 0) rotate(${rot2}deg) scale(0.85)`,
            opacity: 0,
            offset: 1,
          },
        ],
        {
          duration,
          delay,
          easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
          fill: "forwards",
        }
      );

      anim.onfinish = () => {
        el.remove();
        activeCount = Math.max(0, activeCount - 1);
      };
      anim.oncancel = () => {
        el.remove();
        activeCount = Math.max(0, activeCount - 1);
      };
    } else {
      window.setTimeout(() => {
        el.remove();
        activeCount = Math.max(0, activeCount - 1);
      }, 80);
    }
  }

  container.appendChild(frag);
}

/**
 * Fires a lightweight dual-cannon 8-bit celebration without any rAF loop.
 */
export function firePixelSalvo(colors?: string[], zIndex = 99999): void {
  pixelConfetti({
    particleCount: 22,
    angle: 60,
    spread: 58,
    startVelocity: 40,
    origin: { x: 0.04, y: 0.72 },
    colors,
    zIndex,
  });
  pixelConfetti({
    particleCount: 22,
    angle: 120,
    spread: 58,
    startVelocity: 40,
    origin: { x: 0.96, y: 0.72 },
    colors,
    zIndex,
  });
}
