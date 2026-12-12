import React, { useEffect, useRef } from 'react';

export type Scroll3DPreset =
  | 'hero-fold'
  | 'slide-depth'
  | 'card-fan-left'
  | 'card-fan-center'
  | 'card-fan-right'
  | 'book-left'
  | 'book-right'
  | 'elevate-deck'
  | 'curtain-rise';

interface Scroll3DMotionProps {
  children: React.ReactNode;
  preset: Scroll3DPreset;
  className?: string;
  /** Optional subtle stagger offset in viewport progress (0 to 0.18) */
  stagger?: number;
}

interface PresetConfig {
  inRx: number;
  outRx: number;
  inRy: number;
  outRy: number;
  inRz: number;
  outRz: number;
  inY: number;
  outY: number;
  inX: number;
  outX: number;
  inScale: number;
  outScale: number;
  minOpacity: number;
  perspective: number;
}

const PRESET_MAP: Record<Scroll3DPreset, PresetConfig> = {
  'hero-fold': {
    inRx: 6,
    outRx: -10,
    inRy: -3,
    outRy: 5,
    inRz: 0,
    outRz: 0,
    inY: 16,
    outY: -34,
    inX: 0,
    outX: 0,
    inScale: 0.98,
    outScale: 0.94,
    minOpacity: 0.55,
    perspective: 1200,
  },
  'slide-depth': {
    inRx: 7,
    outRx: -6,
    inRy: -5,
    outRy: 5,
    inRz: 0,
    outRz: 0,
    inY: 26,
    outY: -22,
    inX: -14,
    outX: 12,
    inScale: 0.97,
    outScale: 0.97,
    minOpacity: 0.45,
    perspective: 1100,
  },
  'card-fan-left': {
    inRx: 11,
    outRx: -9,
    inRy: 7,
    outRy: -6,
    inRz: -1.2,
    outRz: 1,
    inY: 34,
    outY: -26,
    inX: -10,
    outX: -6,
    inScale: 0.95,
    outScale: 0.96,
    minOpacity: 0.4,
    perspective: 1000,
  },
  'card-fan-center': {
    inRx: 12,
    outRx: -10,
    inRy: 0,
    outRy: 0,
    inRz: 0,
    outRz: 0,
    inY: 38,
    outY: -28,
    inX: 0,
    outX: 0,
    inScale: 0.94,
    outScale: 0.95,
    minOpacity: 0.4,
    perspective: 1000,
  },
  'card-fan-right': {
    inRx: 11,
    outRx: -9,
    inRy: -7,
    outRy: 6,
    inRz: 1.2,
    outRz: -1,
    inY: 34,
    outY: -26,
    inX: 10,
    outX: 6,
    inScale: 0.95,
    outScale: 0.96,
    minOpacity: 0.4,
    perspective: 1000,
  },
  'book-left': {
    inRx: 5,
    outRx: -6,
    inRy: -11,
    outRy: 9,
    inRz: 0,
    outRz: 0,
    inY: 28,
    outY: -24,
    inX: -18,
    outX: -10,
    inScale: 0.95,
    outScale: 0.96,
    minOpacity: 0.42,
    perspective: 1250,
  },
  'book-right': {
    inRx: 5,
    outRx: -6,
    inRy: 11,
    outRy: -9,
    inRz: 0,
    outRz: 0,
    inY: 28,
    outY: -24,
    inX: 18,
    outX: 10,
    inScale: 0.95,
    outScale: 0.96,
    minOpacity: 0.42,
    perspective: 1250,
  },
  'elevate-deck': {
    inRx: 13,
    outRx: -9,
    inRy: -3,
    outRy: 3,
    inRz: 0,
    outRz: 0,
    inY: 40,
    outY: -26,
    inX: 0,
    outX: 0,
    inScale: 0.94,
    outScale: 0.96,
    minOpacity: 0.42,
    perspective: 1150,
  },
  'curtain-rise': {
    inRx: 10,
    outRx: -5,
    inRy: 0,
    outRy: 0,
    inRz: 0,
    outRz: 0,
    inY: 32,
    outY: -16,
    inX: 0,
    outX: 0,
    inScale: 0.96,
    outScale: 0.98,
    minOpacity: 0.5,
    perspective: 1100,
  },
};

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Bidirectional 3D scroll-in & scroll-out wrapper.
 * - Elements enter from the bottom with a 3D `in*` posture, settle flat (`0deg`, `scale 1`, `opacity 1`)
 *   across the center reading zone, and smoothly exit out the top with their `out*` 3D posture.
 * - Reverses seamlessly when scrolling back up.
 */
export const Scroll3DMotion: React.FC<Scroll3DMotionProps> = ({
  children,
  preset,
  className = '',
  stagger = 0,
}) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) {
      el.style.transform = '';
      el.style.opacity = '1';
      return;
    }

    const cfg = PRESET_MAP[preset];
    let currentP = 0;
    let targetP = 0;
    let rafId = 0;
    let running = false;

    const computeTarget = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const elCenter = rect.top + rect.height / 2;
      // Normalized position: >0 means below center (entering), <0 means above center (exiting)
      const raw = (elCenter - vh / 2) / (vh * 0.62);
      targetP = Math.max(-1.25, Math.min(1.25, raw));
    };

    const applyTransform = (p: number) => {
      const vw = window.innerWidth;
      const resp = vw < 640 ? 0.48 : vw < 1024 ? 0.75 : 1;

      // Dead-zone plateau around center so reading/clicking is crisp & stable
      const deadZone = 0.34;
      const shifted = p > 0 ? Math.max(0, p - stagger) : Math.min(0, p + stagger * 0.5);

      let rx = 0;
      let ry = 0;
      let rz = 0;
      let tx = 0;
      let ty = 0;
      let scale = 1;
      let opacity = 1;

      if (shifted > deadZone) {
        // Scrolling IN from bottom (or scrolling OUT bottom when scrolling up)
        const t = Math.min(1, (shifted - deadZone) / (1 - deadZone));
        const e = easeOutCubic(t);
        rx = cfg.inRx * e * resp;
        ry = cfg.inRy * e * resp;
        rz = cfg.inRz * e * resp;
        tx = cfg.inX * e * resp;
        ty = cfg.inY * e * resp;
        scale = 1 - (1 - cfg.inScale) * e * resp;
        opacity = 1 - (1 - cfg.minOpacity) * e;
      } else if (shifted < -deadZone) {
        // Scrolling OUT at top (or scrolling IN from top when scrolling up)
        const t = Math.min(1, (-shifted - deadZone) / (1 - deadZone));
        const e = easeOutCubic(t);
        rx = cfg.outRx * e * resp;
        ry = cfg.outRy * e * resp;
        rz = cfg.outRz * e * resp;
        tx = cfg.outX * e * resp;
        ty = cfg.outY * e * resp;
        scale = 1 - (1 - cfg.outScale) * e * resp;
        opacity = 1 - (1 - cfg.minOpacity) * e;
      }

      el.style.transform = `perspective(${cfg.perspective}px) translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale3d(${scale.toFixed(4)}, ${scale.toFixed(4)}, 1)`;
      el.style.opacity = opacity.toFixed(3);
    };

    const tick = () => {
      const diff = targetP - currentP;
      if (Math.abs(diff) < 0.0015) {
        currentP = targetP;
        applyTransform(currentP);
        running = false;
        return;
      }
      currentP += diff * 0.11;
      applyTransform(currentP);
      rafId = window.requestAnimationFrame(tick);
    };

    const onScrollOrResize = () => {
      computeTarget();
      if (!running) {
        running = true;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    // Set initial pose immediately without jump
    computeTarget();
    currentP = targetP;
    applyTransform(currentP);

    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [preset, stagger]);

  return (
    <div
      ref={ref}
      className={`preserve-3d will-change-transform ${className}`}
    >
      {children}
    </div>
  );
};
