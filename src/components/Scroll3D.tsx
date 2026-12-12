import React, { useEffect, useRef, useState } from 'react';

interface Scroll3DStageProps {
  children: React.ReactNode;
  className?: string;
  /** Maximum X-axis tilt in degrees when scrolling off-center */
  maxRotateX?: number;
  /** Maximum Y-axis tilt in degrees when scrolling off-center */
  maxRotateY?: number;
  /** Vertical parallax offset in px (positive moves down as you scroll down) */
  parallaxY?: number;
  /** Subtle scale shift at center vs edges (e.g. 0.03) */
  scaleShift?: number;
  /** Perspective distance in px */
  perspective?: number;
}

export const Scroll3DStage: React.FC<Scroll3DStageProps> = ({
  children,
  className = '',
  maxRotateX = 7,
  maxRotateY = 3,
  parallaxY = 24,
  scaleShift = 0.025,
  perspective = 1200,
}) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) {
      el.style.transform = '';
      return;
    }

    let currentProgress = 0;
    let targetProgress = 0;
    let rafId = 0;
    let isRunning = false;

    const computeTarget = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const center = rect.top + rect.height / 2;
      const raw = (center - vh / 2) / (vh * 0.75);
      targetProgress = Math.max(-1, Math.min(1, raw));
    };

    const applyTransform = (p: number) => {
      const vw = window.innerWidth;
      const responsiveFactor = vw < 640 ? 0.45 : vw < 1024 ? 0.72 : 1;

      const rx = (-p * maxRotateX * responsiveFactor).toFixed(2);
      const ry = (p * maxRotateY * responsiveFactor).toFixed(2);
      const ty = (p * parallaxY * responsiveFactor).toFixed(2);
      const scale = (1 - Math.abs(p) * scaleShift * responsiveFactor).toFixed(4);

      el.style.transform = `perspective(${perspective}px) translate3d(0, ${ty}px, 0) rotateX(${rx}deg) rotateY(${ry}deg) scale3d(${scale}, ${scale}, 1)`;
    };

    const tick = () => {
      const diff = targetProgress - currentProgress;
      if (Math.abs(diff) < 0.001) {
        currentProgress = targetProgress;
        applyTransform(currentProgress);
        isRunning = false;
        return;
      }
      currentProgress += diff * 0.12;
      applyTransform(currentProgress);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      computeTarget();
      if (!isRunning) {
        isRunning = true;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    // Initial position without jump
    computeTarget();
    currentProgress = targetProgress;
    applyTransform(currentProgress);

    window.addEventListener('scroll', startLoop, { passive: true });
    window.addEventListener('resize', startLoop, { passive: true });

    return () => {
      window.removeEventListener('scroll', startLoop);
      window.removeEventListener('resize', startLoop);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [maxRotateX, maxRotateY, parallaxY, scaleShift, perspective]);

  return (
    <div
      ref={ref}
      className={`preserve-3d will-change-transform ${className}`}
    >
      {children}
    </div>
  );
};

interface Scroll3DRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

export const Scroll3DReveal: React.FC<Scroll3DRevealProps> = ({
  children,
  className = '',
  delayMs = 0,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;

    if (!('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.06,
        rootMargin: '0px 0px -24px 0px',
      },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: visible ? `${delayMs}ms` : '0ms',
      }}
      className={`scroll-3d-reveal ${visible ? 'is-in-view' : ''} ${className}`}
    >
      {children}
    </div>
  );
};
