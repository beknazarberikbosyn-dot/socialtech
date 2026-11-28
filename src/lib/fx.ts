// Interaction effects, installed once from Layout via event delegation, so
// components only opt in with class names / data attributes:
//   .btn, .choice, .face, .seg button  → ripple on press
//   .tilt                              → 3D tilt toward the cursor
//   .card, .tilt, .glow                → spotlight that follows the cursor (--mx/--my)
//   [data-reveal] (+ style --i)        → fade/slide in when scrolled into view
// Everything respects prefers-reduced-motion.

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function installFx(): () => void {
  const root = document.documentElement;
  root.classList.add("fx");
  if (prefersReducedMotion()) root.classList.add("calm");

  // ── Ripple ────────────────────────────────────────────
  const onDown = (e: PointerEvent) => {
    if (prefersReducedMotion()) return;
    const el = (e.target as HTMLElement).closest<HTMLElement>(".btn, .choice, .face, .seg button, .icon-btn");
    if (!el || (el as HTMLButtonElement).disabled) return;
    const r = el.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2.2;
    const s = document.createElement("span");
    s.className = "ripple";
    s.style.width = s.style.height = `${size}px`;
    s.style.left = `${e.clientX - r.left - size / 2}px`;
    s.style.top = `${e.clientY - r.top - size / 2}px`;
    el.appendChild(s);
    s.addEventListener("animationend", () => s.remove());
  };

  // ── Tilt + spotlight ──────────────────────────────────
  let active: HTMLElement | null = null;
  const release = (el: HTMLElement) => {
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--nx", "0");
    el.style.setProperty("--ny", "0");
    el.classList.remove("hovering");
  };
  let frame = 0;
  let last: PointerEvent | null = null;
  const apply = () => {
    frame = 0;
    const e = last;
    if (!e) return;
    root.style.setProperty("--cx", `${e.clientX}px`);
    root.style.setProperty("--cy", `${e.clientY}px`);
    const el = (e.target as HTMLElement | null)?.closest?.<HTMLElement>(".tilt, .glow, .card") ?? null;
    if (active && active !== el) release(active);
    active = el;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.classList.add("hovering");
    el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    el.style.setProperty("--nx", (x - 0.5).toFixed(3));
    el.style.setProperty("--ny", (y - 0.5).toFixed(3));
    if (el.classList.contains("tilt") && !prefersReducedMotion()) {
      el.style.setProperty("--rx", `${((0.5 - y) * 9).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${((x - 0.5) * 11).toFixed(2)}deg`);
    }
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    last = e;
    if (!frame) frame = requestAnimationFrame(apply);
  };
  const onLeaveDoc = () => {
    if (active) release(active);
    active = null;
  };

  // ── Scroll reveal ─────────────────────────────────────
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      }),
    { threshold: 0.08, rootMargin: "0px 0px -6% 0px" }
  );
  const scan = () =>
    document.querySelectorAll<HTMLElement>("[data-reveal]:not([data-seen])").forEach((el) => {
      el.setAttribute("data-seen", "");
      if (prefersReducedMotion()) el.classList.add("in");
      else io.observe(el);
    });
  const mo = new MutationObserver(scan);
  mo.observe(document.body, { childList: true, subtree: true });
  scan();

  // ── Scrolled header ───────────────────────────────────
  const onScroll = () => root.classList.toggle("scrolled", window.scrollY > 8);
  onScroll();

  document.addEventListener("pointerdown", onDown);
  document.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerleave", onLeaveDoc);
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    document.removeEventListener("pointerdown", onDown);
    document.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerleave", onLeaveDoc);
    window.removeEventListener("scroll", onScroll);
    mo.disconnect();
    io.disconnect();
  };
}

const CONFETTI = ["#14b8a6", "#f59e0b", "#fb7185", "#38bdf8", "#a78bfa", "#facc15"];

/** Small celebratory burst from a screen point (e.g. a correct answer). */
export function confetti(x: number, y: number, count = 28) {
  if (prefersReducedMotion()) return;
  const host = document.createElement("div");
  host.className = "confetti";
  host.style.left = `${x}px`;
  host.style.top = `${y}px`;
  for (let i = 0; i < count; i++) {
    const p = document.createElement("i");
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const dist = 70 + Math.random() * 110;
    p.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
    p.style.setProperty("--dy", `${Math.sin(angle) * dist - 60}px`);
    p.style.setProperty("--rot", `${Math.random() * 720 - 360}deg`);
    p.style.background = CONFETTI[i % CONFETTI.length];
    p.style.animationDelay = `${Math.random() * 60}ms`;
    if (i % 3 === 0) p.style.borderRadius = "50%";
    host.appendChild(p);
  }
  document.body.appendChild(host);
  setTimeout(() => host.remove(), 1400);
}
