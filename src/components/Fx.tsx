import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../lib/fx";

/** Number that counts up when it scrolls into view. */
export function CountUp({ value, decimals = 0, duration = 1200 }: { value: number; decimals?: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(prefersReducedMotion() ? value : 0);
  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(value);
      return;
    }
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, (now - t0) / duration);
        setShown(value * (1 - Math.pow(1 - k, 3)));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);
  return <span ref={ref}>{shown.toFixed(decimals)}</span>;
}

/** Qoshqar müiz (ram's horn) — the classic Kazakh ornament, as a reusable mark. */
export function Ornament({ size = 48, className = "" }: { size?: number; className?: string }) {
  return (
    <svg className={`ornament ${className}`} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path
        d="M24 31 C24 19 15 10 9 15 C4 19 8 27 13 25 C17 23 15 18 12 19 M24 31 C24 19 33 10 39 15 C44 19 40 27 35 25 C31 23 33 18 36 19 M24 31 V42 M18 42 H30"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Animated "thinking" dots. */
export function Dots() {
  return (
    <span className="dots" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}
