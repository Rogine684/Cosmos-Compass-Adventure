import { cn } from "@/lib/utils";
import { usePauseOffscreen } from "@/hooks/use-pause-offscreen";
import { useId, useMemo, type ReactNode } from "react";

const BULB_COLORS = ["#ef4444", "#f59e0b", "#22c55e", "#38bdf8", "#f472b6"];

/** Deterministic pseudo-random value (0–1) so flakes stay put across renders. */
function seeded(value: number) {
  const x = Math.sin(value * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Falling snow. Pointer-events free, so it never blocks a tap. Use `contained`
 * to fill the section it sits in instead of the whole viewport — that keeps the
 * flakes behind the section's own text and cards.
 */
export function Snowfall({
  count = 32,
  className,
  contained = false,
}: {
  count?: number;
  className?: string;
  contained?: boolean;
}) {
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => ({
        left: seeded(index + 1) * 100,
        delay: seeded(index + 11) * 14,
        duration: 12 + seeded(index + 21) * 14,
        size: 3 + seeded(index + 31) * 6,
        opacity: 0.35 + seeded(index + 41) * 0.5,
        drift: seeded(index + 51) * 6 - 3,
      })),
    [count],
  );
  const layer = usePauseOffscreen<HTMLDivElement>();

  return (
    <div
      ref={layer}
      aria-hidden="true"
      className={cn(
        "pointer-events-none overflow-hidden",
        contained ? "absolute inset-0 z-0" : "fixed inset-0 z-30",
        className,
      )}
    >
      {flakes.map((flake, index) => (
        <span
          key={index}
          className="christmas-snow absolute top-[-4vh] rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.9)]"
          style={{
            left: `${flake.left}%`,
            width: flake.size,
            height: flake.size,
            opacity: flake.opacity,
            animationDelay: `${flake.delay}s`,
            animationDuration: `${flake.duration}s`,
            ["--drift" as string]: `${flake.drift}vw`,
          }}
        />
      ))}
    </div>
  );
}

/**
 * A thick pine rope strung with glowing glass bulbs, hung along the top of a
 * section. Three stacked strokes give the rope depth, each bulb gets a
 * specular highlight and a wide coloured halo.
 */
export function ChristmasGarland({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-x-0 top-0 h-12 overflow-hidden",
        className,
      )}
    >
      <svg
        className="absolute inset-x-0 top-0 h-11 w-full"
        viewBox="0 0 1200 44"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 6C200 40 400 40 600 14S1000 40 1200 10"
          stroke="#052e1a"
          strokeWidth="11"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M0 3C200 37 400 37 600 11S1000 37 1200 7"
          stroke="#166534"
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M0 1C200 35 400 35 600 9S1000 35 1200 5"
          stroke="#4ade80"
          strokeOpacity="0.4"
          strokeWidth="1.8"
          fill="none"
        />
      </svg>
      <div className="absolute inset-x-1 top-2 flex justify-between">
        {Array.from({ length: 30 }).map((_, index) => {
          const color = BULB_COLORS[index % BULB_COLORS.length];
          return (
            <span
              key={index}
              className="christmas-bulb relative block h-3 w-2 rounded-full"
              style={{
                backgroundColor: color,
                color,
                animationDelay: `${(index % 7) * 0.26}s`,
                boxShadow: `0 0 9px ${color}, 0 0 22px ${color}80`,
              }}
            >
              <span className="absolute inset-x-[2px] top-[1px] h-1 rounded-full bg-white/70" />
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** A short row of lights, sized for sidebars and cards. */
export function LightStrip({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("flex items-center justify-between gap-1", className)}
    >
      {Array.from({ length: 14 }).map((_, index) => {
        const color = BULB_COLORS[index % BULB_COLORS.length];
        return (
          <span
            key={index}
            className="christmas-bulb block h-1.5 w-1 rounded-b-full"
            style={{
              backgroundColor: color,
              color,
              animationDelay: `${(index % 5) * 0.3}s`,
            }}
          />
        );
      })}
    </div>
  );
}

export function SantaHat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 52" className={className} aria-hidden="true">
      <path
        d="M12 42C15 24 27 8 45 5c9-2 16 3 14 10-2 6-9 8-14 6-6-2-3-10 4-10"
        fill="#dc2626"
      />
      <path d="M44 4c3-6 12-5 14 1 1 4-2 8-6 8-4 1-7-3-8-9Z" fill="#fef2f2" />
      <path
        d="M4 41c6-4 16-6 32-6s26 2 32 6c-3 7-15 10-32 10S7 48 4 41Z"
        fill="#fef2f2"
      />
      <path
        d="M4 41c6-4 16-6 32-6s26 2 32 6"
        stroke="#fecdd3"
        strokeWidth="1.5"
        fill="none"
      />
    </svg>
  );
}

export function Wreath({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {Array.from({ length: 20 }).map((_, index) => {
        const angle = (index / 20) * Math.PI * 2;
        const x = 50 + Math.cos(angle) * 33;
        const y = 50 + Math.sin(angle) * 33;
        const rotation = (angle * 180) / Math.PI + 90;
        return (
          <ellipse
            key={`leaf-${index}`}
            cx={x}
            cy={y}
            rx={9}
            ry={4.4}
            fill={index % 2 === 0 ? "#166534" : "#15803d"}
            transform={`rotate(${rotation} ${x} ${y})`}
          />
        );
      })}
      {[0, 4, 8, 12, 16].map((index) => {
        const angle = (index / 20) * Math.PI * 2 + 0.25;
        const x = 50 + Math.cos(angle) * 27;
        const y = 50 + Math.sin(angle) * 27;
        return (
          <circle key={`berry-${index}`} cx={x} cy={y} r={2.6} fill="#dc2626" />
        );
      })}
      <g transform="translate(50 86)">
        <path
          d="M0 0c-9-3-15-12-9-15 4-2 8 2 9 7 1-5 5-9 9-7 6 3 0 12-9 15Z"
          fill="#dc2626"
        />
        <circle r="2.6" fill="#b91c1c" />
      </g>
    </svg>
  );
}

function Ornament({
  cx,
  cy,
  r,
  color,
}: {
  cx: number;
  cy: number;
  r: number;
  color: string;
}) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={color} />
      <circle
        cx={cx - r * 0.35}
        cy={cy - r * 0.4}
        r={r * 0.34}
        fill="#ffffff"
        opacity="0.55"
      />
    </g>
  );
}

/**
 * A snow-dusted spruce drawn in three tiers, with a shaded left flank, glossy
 * baubles and a glowing star, so it reads as a solid object instead of a flat
 * triangle.
 */
function Pine({ x, scale }: { x: number; scale: number }) {
  const tiers = [
    { y: 4, width: 26, height: 42, fill: "#1c7a45" },
    { y: 30, width: 33, height: 44, fill: "#16683b" },
    { y: 58, width: 40, height: 40, fill: "#0f522c" },
  ];

  return (
    <g transform={`translate(${x} 0) scale(${scale})`}>
      <rect x="-4" y="84" width="8" height="17" rx="2.5" fill="#7c3f12" />
      <rect
        x="-4"
        y="84"
        width="3"
        height="17"
        rx="1.5"
        fill="#5a2c0b"
        opacity="0.6"
      />
      {tiers.map((tier) => (
        <g key={tier.y}>
          <path
            d={`M0 ${tier.y} ${tier.width} ${tier.y + tier.height}H${-tier.width}Z`}
            fill={tier.fill}
          />
          <path
            d={`M0 ${tier.y} ${-tier.width} ${tier.y + tier.height}H${-tier.width * 0.3}Z`}
            fill="#04150c"
            opacity="0.28"
          />
          <path
            d={`M0 ${tier.y} ${tier.width * 0.66} ${tier.y + tier.height * 0.52}Q0 ${
              tier.y + tier.height * 0.3
            } ${-tier.width * 0.66} ${tier.y + tier.height * 0.52}Z`}
            fill="#f8fafc"
            opacity="0.92"
          />
          <path
            d={`M0 ${tier.y} ${tier.width * 0.5} ${tier.y + tier.height * 0.38}Q0 ${
              tier.y + tier.height * 0.22
            } ${-tier.width * 0.5} ${tier.y + tier.height * 0.38}Z`}
            fill="#ffffff"
            opacity="0.5"
          />
        </g>
      ))}
      <circle cx="0" cy="2" r="9" fill="#fde68a" opacity="0.35" />
      <path
        d="M0 -6l2.4 5.6 6 .6-4.6 4 1.4 6L0 7.2l-5.2 3 1.4-6-4.6-4 6-.6L0-6Z"
        fill="#fbbf24"
        stroke="#b45309"
        strokeWidth="0.7"
      />
      <Ornament cx={-13} cy={52} r={2.8} color="#dc2626" />
      <Ornament cx={11} cy={62} r={2.5} color="#fbbf24" />
      <Ornament cx={-7} cy={76} r={2.8} color="#38bdf8" />
      <Ornament cx={19} cy={82} r={2.4} color="#f472b6" />
    </g>
  );
}

/** A cluster of decorated 3D trees, for hero corners and greeting bands. */
export function ChristmasTrees({ className }: { className?: string }) {
  return (
    // The top of the viewBox sits above the trees so the star on the tallest
    // spruce is never clipped by the frame.
    <svg viewBox="0 -18 260 150" className={className} aria-hidden="true">
      <ellipse
        cx="130"
        cy="124"
        rx="118"
        ry="8"
        fill="#3f0a10"
        opacity="0.28"
      />
      <ellipse
        cx="130"
        cy="120"
        rx="96"
        ry="10"
        fill="#e2e8f0"
        opacity="0.55"
      />
      <Pine x={70} scale={0.9} />
      <Pine x={175} scale={0.72} />
      <Pine x={128} scale={1.15} />
    </svg>
  );
}

export function HolidayStar({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.5l2.6 6.2 6.7.6-5.1 4.4 1.5 6.6L12 16.9l-5.7 3.4 1.5-6.6L2.7 9.3l6.7-.6L12 2.5Z"
        fill="#fbbf24"
        stroke="#f59e0b"
        strokeWidth="1"
      />
    </svg>
  );
}

export function Holly({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 24" className={className} aria-hidden="true">
      <path d="M9 3c5 0 9 4 9 8-5 0-9-3-9-8Z" fill="#15803d" />
      <path d="M23 3c-5 0-9 4-9 8 5 0 9-3 9-8Z" fill="#166534" />
      <path d="M9 12c5 0 9 3 9 8-5 0-9-4-9-8Z" fill="#166534" />
      <path d="M23 12c-5 0-9 3-9 8 5 0 9-4 9-8Z" fill="#15803d" />
      <circle cx="16" cy="10" r="2.2" fill="#dc2626" />
      <circle cx="12" cy="16" r="2.2" fill="#dc2626" />
      <circle cx="20" cy="16" r="2.2" fill="#dc2626" />
    </svg>
  );
}

/**
 * Red banner for the guest profile pages. Lights and sparkles sit behind the
 * page's own heading — deliberately no snowfall.
 */
export function FestivePanel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#8b0f20] via-[#7a0f1c] to-[#5f0a14] px-5 py-5 text-white shadow-sm",
        className,
      )}
    >
      <GlowLights count={8} />
      <Sparkles count={8} />
      <Holly className="christmas-float pointer-events-none absolute top-2 right-3 size-7 opacity-90" />
      <div className="relative">
        <LightStrip className="mb-3 max-w-[240px] opacity-90" />
        {children}
      </div>
    </div>
  );
}

export function FestivePill({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-gradient-to-r from-emerald-50 via-white to-rose-50 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.02em] text-emerald-800 shadow-sm",
        className,
      )}
    >
      <HolidayStar className="size-3.5 shrink-0" />
      {children}
      <Holly className="size-4 shrink-0" />
    </span>
  );
}

export function HollyDivider({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("flex items-center gap-3", className)}
    >
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-emerald-300/80 to-emerald-300/40" />
      <Holly className="size-5 shrink-0" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-emerald-300/80 to-emerald-300/40" />
    </div>
  );
}

/** One tied branch of holly leaves and red berries, laid horizontally. */
export function HollySprig({
  className,
  flipped = false,
  width,
  height,
}: {
  className?: string;
  flipped?: boolean;
  width?: number;
  height?: number;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex items-center rounded-full bg-emerald-950/10 shadow-sm",
        flipped && "rotate-180",
        className,
      )}
      style={{
        width: width ? `${width}px` : undefined,
        height: height ? `${height}px` : undefined,
      }}
    >
      <svg
        viewBox="0 0 120 26"
        className={cn("size-full", !flipped ? "rotate-0" : "rotate-180")}
        aria-hidden="true"
      >
        <g>
          {Array.from({ length: 6 }).map((_, index) => {
            const baseX = 10 + index * 18;
            const leafColor = index % 2 === 0 ? "#166534" : "#15803d";
            return (
              <g key={index}>
                <path
                  d={`M${baseX} 14c4 -5 12 -8 16 -4 -2 -5 -8 -6 -16 -2Z`}
                  fill={leafColor}
                  stroke="#0b3d21"
                  strokeWidth="0.5"
                />
                <path
                  d={`M${baseX} 22c4 -5 12 -8 16 -4 -2 -5 -8 -6 -16 -2Z`}
                  fill="#22c55e"
                  opacity="0.85"
                  stroke="#0b3d21"
                  strokeWidth="0.5"
                />
              </g>
            );
          })}
        </g>
        <circle
          cx="40"
          cy="13"
          r="2.6"
          fill="#b91c1c"
          stroke="#7f1d1d"
          strokeWidth="0.6"
        />
        <circle
          cx="68"
          cy="13"
          r="2.6"
          fill="#b91c1c"
          stroke="#7f1d1d"
          strokeWidth="0.6"
        />
        <circle
          cx="92"
          cy="13"
          r="2.6"
          fill="#b91c1c"
          stroke="#7f1d1d"
          strokeWidth="0.6"
        />
      </svg>
    </span>
  );
}

/** A wrapped box with a red ribbon cross and a gold bow/loop on top. */
export function GiftBox({
  className,
  width,
  height,
}: {
  className?: string;
  width?: number;
  height?: number;
}) {
  return (
    <svg
      viewBox="0 0 32 28"
      className={cn("shrink-0", className)}
      style={{
        width: width ? `${width}px` : undefined,
        height: height ? `${height}px` : undefined,
      }}
      aria-hidden="true"
    >
      <rect x="3" y="9" width="26" height="17" rx="1.6" fill="#7c2d12" />
      <path d="M11 9H21V23H11Z" fill="#dc2626" />
      <path d="M3 9H29V26H3Z" fill="none" stroke="#7f1d1d" strokeWidth="1" />
      <path
        d="M14 9V4a4 4 0 0 1 4 4Z"
        fill="#fef3c7"
        stroke="#92400e"
        strokeWidth="1"
      />
      <path
        d="M18 6c2 3 3 5.5 5 6 -2 1 -4 2 -5 0 -1 -1.5 -2 -3 -3 -5Z"
        fill="#f59e0b"
        stroke="#78350f"
        strokeWidth="1"
      />
    </svg>
  );
}

/** A candy-cane silhouette. */
export function CandyCane({
  className,
  width,
  height,
}: {
  className?: string;
  width?: number;
  height?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 32"
      className={cn("shrink-0", className)}
      style={{
        width: width ? `${width}px` : undefined,
        height: height ? `${height}px` : undefined,
      }}
      aria-hidden="true"
    >
      <path
        d="M5 4c-1 3-3 5-3 9h6c1 0 2 0 3 2-3 2-5 5-5 9H2c0 3 0 5 3 6 2 1 5 0 5-3 0-2 1-3 4-3-3 0-5 1-5 4v6c0 1 1 2 2 2s2-1 2-2V19c0-3-2-4-4-4h3c1 0 2 0 2-2 3-3 5-5 5-9 0-1 0-3-1-3-1 0-2-1-1-2h-4c0 1-1 2-2 2"
        fill="#ffffff"
        stroke="#991b1b"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** A big glass candy with a wrapped twist top, striped vertically. */
export function CandyLollipop({
  className,
  width,
  height,
}: {
  className?: string;
  width?: number;
  height?: number;
}) {
  return (
    <svg
      viewBox="0 0 28 40"
      className={cn("shrink-0", className)}
      style={{
        width: width ? `${width}px` : undefined,
        height: height ? `${height}px` : undefined,
      }}
      aria-hidden="true"
    >
      <path
        d="M13 4a4 4 0 0 1 4 4 4 4 0 0 1 -4 4 4 4 0 0 1 -4 -4 4 4 0 0 1 4 -4Z"
        fill="#fef3c7"
        stroke="#92400e"
        strokeWidth="1"
      />
      <path
        d="M14 9v26a2 2 0 0 0 4 0 2 2 0 0 0 -4 0Z"
        fill="#fef3c7"
        stroke="none"
      />
      <path
        d="M14 9v26"
        stroke="#92400e"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="10" cy="22" r="4" fill="#ef4444" opacity="0.9" />
      <circle cx="18" cy="22" r="4" fill="#38bdf8" opacity="0.9" />
    </svg>
  );
}

/** A small jingle-bell. */
export function Bell({
  className,
  width,
  height,
}: {
  className?: string;
  width?: number;
  height?: number;
}) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={cn("shrink-0", className)}
      style={{
        width: width ? `${width}px` : undefined,
        height: height ? `${height}px` : undefined,
      }}
      aria-hidden="true"
    >
      <path
        d="M10 2c-2 -1.4 -5 -2 -6 -2 -2 0 -3 1.2 -2 3.4v7.2c0 4.4 4.4 6 6 6 1.3 0 4-1.2 4-4V5.4c1 -2.2 -2 -3.4 -4-3.4 -1 0 -4 0.6 -4 2Z"
        fill="#fef3c7"
        stroke="#92400e"
        strokeWidth="1"
      />
      <path
        d="M10 10v7M9 13l1 1 1 -1"
        stroke="#0b3d21"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="17.5" r="1.3" fill="#92400e" />
    </svg>
  );
}

const ORNAMENT_PALETTES = {
  red: { light: "#ff9aa4", mid: "#e11d3c", dark: "#6a0a16" },
  gold: { light: "#fff3c4", mid: "#f0b429", dark: "#8a5a06" },
  emerald: { light: "#b7f7d0", mid: "#1a9e56", dark: "#06502a" },
  ice: { light: "#d6f4ff", mid: "#31a9dd", dark: "#08476a" },
  plum: { light: "#edcdff", mid: "#9a48d0", dark: "#420f5e" },
} as const;

export type OrnamentColor = keyof typeof ORNAMENT_PALETTES;

/**
 * A glossy glass bauble with a gold cap, specular highlight and floor shadow.
 * The radial gradient does the 3D work, so it stays crisp at any size.
 */
export function OrnamentBall({
  className,
  color = "red",
  size = 48,
  hang = false,
}: {
  className?: string;
  color?: OrnamentColor;
  size?: number;
  hang?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const palette = ORNAMENT_PALETTES[color];
  return (
    <svg
      viewBox="0 0 64 96"
      width={size}
      height={(size / 64) * 96}
      className={cn("shrink-0 overflow-visible", className)}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`ball-${id}`} cx="34%" cy="26%" r="80%">
          <stop offset="0%" stopColor={palette.light} />
          <stop offset="35%" stopColor={palette.mid} />
          <stop offset="100%" stopColor={palette.dark} />
        </radialGradient>
        <linearGradient id={`cap-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff6d0" />
          <stop offset="45%" stopColor="#e2ab30" />
          <stop offset="100%" stopColor="#8f6410" />
        </linearGradient>
      </defs>
      {hang && (
        <line
          x1="32"
          y1="0"
          x2="32"
          y2="17"
          stroke={`url(#cap-${id})`}
          strokeWidth="1.6"
        />
      )}
      <circle
        cx="32"
        cy="19"
        r="3"
        fill="none"
        stroke={`url(#cap-${id})`}
        strokeWidth="1.6"
      />
      <rect
        x="27"
        y="21"
        width="10"
        height="7"
        rx="2.4"
        fill={`url(#cap-${id})`}
      />
      <circle cx="32" cy="52" r="23" fill={`url(#ball-${id})`} />
      <path
        d="M13 46c4 12 16 19 30 14"
        stroke="#ffffff"
        strokeOpacity="0.3"
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
      />
      <ellipse
        cx="23"
        cy="41"
        rx="5.5"
        ry="8"
        transform="rotate(-30 23 41)"
        fill="#ffffff"
        opacity="0.55"
      />
      <circle cx="20.5" cy="36.5" r="2.2" fill="#ffffff" opacity="0.9" />
      <ellipse cx="32" cy="79" rx="11" ry="3" fill="#3f0a10" opacity="0.25" />
    </svg>
  );
}

/** A sagging pine rope with a row of swinging glass baubles. */
export function HangingOrnaments({
  className,
  colors = ["red", "gold", "emerald", "ice", "plum", "red", "gold"],
}: {
  className?: string;
  colors?: OrnamentColor[];
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-x-0 top-0 h-56 overflow-hidden",
        className,
      )}
    >
      <svg
        className="absolute inset-x-0 top-0 h-14 w-full"
        viewBox="0 0 1200 60"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 4C200 48 400 48 600 14S1000 48 1200 8"
          stroke="#0f5132"
          strokeWidth="7"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M0 2C200 46 400 46 600 12S1000 46 1200 6"
          stroke="#4ade80"
          strokeOpacity="0.45"
          strokeWidth="1.8"
          fill="none"
        />
      </svg>
      <div className="absolute inset-x-0 top-0 flex justify-between px-1 sm:px-6">
        {colors.map((color, index) => (
          <div
            key={index}
            className="christmas-swing"
            style={{
              animationDelay: `${index * 0.4}s`,
              marginTop: `${14 + (index % 3) * 12}px`,
            }}
          >
            <OrnamentBall
              color={color}
              hang
              size={index % 3 === 0 ? 46 : index % 3 === 1 ? 34 : 26}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/** A stack of three wrapped presents with shaded faces, ribbons and bows. */
export function GiftPile({
  className,
  width = 190,
}: {
  className?: string;
  width?: number;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 200 128"
      width={width}
      height={(width / 200) * 128}
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`red-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff6b7d" />
          <stop offset="45%" stopColor="#d61f3c" />
          <stop offset="100%" stopColor="#7a0a19" />
        </linearGradient>
        <linearGradient id={`emerald-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5ee08f" />
          <stop offset="45%" stopColor="#1a9e56" />
          <stop offset="100%" stopColor="#05492a" />
        </linearGradient>
        <linearGradient id={`ribbon-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff6d0" />
          <stop offset="50%" stopColor="#efc14a" />
          <stop offset="100%" stopColor="#a97a12" />
        </linearGradient>
      </defs>

      <ellipse cx="100" cy="121" rx="82" ry="7" fill="#3f0a10" opacity="0.32" />

      {/* emerald gift, behind */}
      <path d="M96 72 L106 62 H160 L150 72 Z" fill="#2fbb6a" />
      <path d="M150 72 L160 62 V96 L150 106 Z" fill="#0a5f34" />
      <path d="M96 72 H150 V106 H96 Z" fill={`url(#emerald-${id})`} />
      <path d="M118 72 L128 62 H138 L128 72 Z" fill={`url(#ribbon-${id})`} />
      <rect x="118" y="72" width="10" height="34" fill={`url(#ribbon-${id})`} />
      <path d="M128 72 L138 62 V96 L128 106 Z" fill="#c99a1e" opacity="0.85" />
      <ellipse
        cx="117"
        cy="66"
        rx="7.5"
        ry="4"
        transform="rotate(-20 117 66)"
        fill={`url(#ribbon-${id})`}
      />
      <ellipse
        cx="141"
        cy="66"
        rx="7.5"
        ry="4"
        transform="rotate(20 141 66)"
        fill={`url(#ribbon-${id})`}
      />
      <circle cx="129" cy="67" r="3.4" fill="#a97a12" />

      {/* red gift, front */}
      <path d="M18 66 L30 54 H98 L86 66 Z" fill="#ef4a62" />
      <path d="M86 66 L98 54 V100 L86 112 Z" fill="#8a0d1e" />
      <path d="M18 66 H86 V112 H18 Z" fill={`url(#red-${id})`} />
      <path d="M46 66 L58 54 H70 L58 66 Z" fill={`url(#ribbon-${id})`} />
      <rect x="46" y="66" width="12" height="46" fill={`url(#ribbon-${id})`} />
      <path d="M58 66 L70 54 V100 L58 112 Z" fill="#c99a1e" opacity="0.85" />
      <ellipse
        cx="43"
        cy="60"
        rx="8"
        ry="4.4"
        transform="rotate(-22 43 60)"
        fill={`url(#ribbon-${id})`}
      />
      <ellipse
        cx="73"
        cy="60"
        rx="8"
        ry="4.4"
        transform="rotate(22 73 60)"
        fill={`url(#ribbon-${id})`}
      />
      <circle cx="58" cy="61" r="3.8" fill="#a97a12" />

      {/* gold gift, on top */}
      <path d="M40 40 L48 32 H78 L70 40 Z" fill="#ffe9a3" />
      <path d="M70 40 L78 32 V50 L70 58 Z" fill="#b07d12" />
      <path d="M40 40 H70 V58 H40 Z" fill="#f0b429" />
      <rect x="52" y="40" width="7" height="18" fill="#fff6d0" />
      <path d="M52 40 L59 32 H66 L59 40 Z" fill="#fff6d0" />
      <circle cx="55.5" cy="35" r="2.6" fill="#a97a12" />
    </svg>
  );
}

/** Soft, out-of-focus coloured lights scattered across a section. */
export function GlowLights({
  className,
  count = 16,
}: {
  className?: string;
  count?: number;
}) {
  const lights = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => ({
        left: seeded(index + 3) * 100,
        top: seeded(index + 13) * 100,
        size: 8 + seeded(index + 23) * 18,
        delay: seeded(index + 33) * 4,
        color: ["#ffd166", "#ff8fa3", "#a7f3c9", "#d6f4ff"][index % 4],
      })),
    [count],
  );
  const layer = usePauseOffscreen<HTMLDivElement>();

  return (
    <div
      ref={layer}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        className,
      )}
    >
      {lights.map((light, index) => (
        <span
          key={index}
          className="christmas-glow absolute rounded-full"
          style={{
            left: `${light.left}%`,
            top: `${light.top}%`,
            width: light.size,
            height: light.size,
            background: `radial-gradient(circle, ${light.color} 0%, transparent 70%)`,
            boxShadow: `0 0 ${light.size}px ${light.color}`,
            animationDelay: `${light.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

/** Twinkling four-point sparkles. */
export function Sparkles({
  className,
  count = 12,
}: {
  className?: string;
  count?: number;
}) {
  const stars = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => ({
        left: seeded(index + 7) * 100,
        top: seeded(index + 17) * 100,
        size: 6 + seeded(index + 27) * 10,
        delay: seeded(index + 37) * 3.5,
      })),
    [count],
  );
  const layer = usePauseOffscreen<HTMLDivElement>();

  return (
    <div
      ref={layer}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        className,
      )}
    >
      {stars.map((star, index) => (
        <svg
          key={index}
          viewBox="0 0 24 24"
          className="christmas-glow absolute"
          style={{
            left: `${star.left}%`,
            top: `${star.top}%`,
            width: star.size,
            height: star.size,
            animationDelay: `${star.delay}s`,
          }}
          aria-hidden="true"
        >
          <path
            d="M12 0c1.4 6.6 5.4 10.6 12 12-6.6 1.4-10.6 5.4-12 12-1.4-6.6-5.4-10.6-12-12C6.6 10.6 10.6 6.6 12 0Z"
            fill="#fff6d0"
          />
        </svg>
      ))}
    </div>
  );
}
