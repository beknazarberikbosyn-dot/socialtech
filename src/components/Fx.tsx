// Drawings for the kit sheet: one pen, 2px key line, round caps.
// Marks, pictograms, the stamp, part tags and the connector layer.
// Source drawings: .inhabited/final/svg/*.svg (inlined as <symbol>s in <SpriteDefs/>).

import { useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";
import { topicById, tr } from "../data/graph";
import { useT } from "../i18n";
import { afterPaint } from "../lib/fx";

const SPRITE = "<defs><pattern id=\"hatch\" width=\"5\" height=\"5\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><rect width=\"5\" height=\"5\" fill=\"var(--card)\"/><line x1=\"0\" y1=\"0\" x2=\"0\" y2=\"5\" stroke=\"var(--verm)\" stroke-width=\"2.2\"/></pattern><pattern id=\"dots\" width=\"4.5\" height=\"4.5\" patternUnits=\"userSpaceOnUse\"><rect width=\"4.5\" height=\"4.5\" fill=\"var(--yellow)\"/><circle cx=\"2.25\" cy=\"2.25\" r=\"1\" fill=\"var(--ink)\"/></pattern><pattern id=\"hatch-big\" width=\"8\" height=\"8\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><line x1=\"0\" y1=\"0\" x2=\"0\" y2=\"8\" stroke=\"var(--verm)\" stroke-width=\"3\"/></pattern></defs><symbol id=\"m-gap\" viewBox=\"-16 -16 32 32\"><circle r=\"10\" fill=\"url(#hatch)\"/><path d=\"M0 0 L7.66 -6.43 A10 10 0 0 0 1.74 -9.85Z\" fill=\"var(--paper)\"/><path d=\"M7.66 -6.43 A10 10 0 1 1 1.74 -9.85\" fill=\"none\" stroke=\"var(--ink)\" stroke-width=\"2.2\" stroke-linecap=\"round\"/></symbol><symbol id=\"m-root\" viewBox=\"-16 -16 32 32\"><circle r=\"14\" fill=\"none\" stroke=\"var(--ink)\" stroke-width=\"2.4\"/><g transform=\"scale(.82)\"><circle r=\"10\" fill=\"url(#hatch)\"/><path d=\"M0 0 L7.66 -6.43 A10 10 0 0 0 1.74 -9.85Z\" fill=\"var(--paper)\"/><path d=\"M7.66 -6.43 A10 10 0 1 1 1.74 -9.85\" fill=\"none\" stroke=\"var(--ink)\" stroke-width=\"2.6\" stroke-linecap=\"round\"/></g></symbol><symbol id=\"m-shaky\" viewBox=\"-16 -16 32 32\"><path d=\"M0 -10 A10 10 0 0 0 0 10Z\" fill=\"url(#dots)\"/><circle r=\"10\" fill=\"none\" stroke=\"var(--ink)\" stroke-width=\"2.2\"/><line x1=\"0\" y1=\"-10\" x2=\"0\" y2=\"10\" stroke=\"var(--ink)\" stroke-width=\"1.6\"/></symbol><symbol id=\"m-solid\" viewBox=\"-16 -16 32 32\"><circle r=\"11\" fill=\"var(--blue)\"/><path d=\"M-5 0.5 L-1.5 4 L5.5 -4\" fill=\"none\" stroke=\"var(--card)\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></symbol><symbol id=\"m-unknown\" viewBox=\"-16 -16 32 32\"><circle r=\"10\" fill=\"none\" stroke=\"var(--ink-2)\" stroke-width=\"2\" stroke-dasharray=\"3.2 3\"/></symbol><symbol id=\"p-point\" viewBox=\"0 0 40 40\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3.5 14.2 L8.6 14.2 L8.6 30.6 L3.5 30.6 Z\"/><path d=\"M8.6 15.6 C11.4 13.6 14.6 12.9 18 13.2 L34 13.4 C36.8 13.5 36.8 18.4 34 18.5 L21.6 18.6\"/><path d=\"M21.6 18.6 C24.4 18.7 24.4 23.2 21.6 23.3 L18.8 23.3 M21.2 23.3 C23.9 23.4 23.9 27.7 21.2 27.8 L18.4 27.8 M20.4 27.8 C22.9 27.9 22.9 31.9 20.4 32 L14.6 32 C12 32 10.2 31.4 8.6 30.2\"/><path d=\"M12.2 18.4 C14.8 18 17.4 18.6 19.4 20.2\"/></g></symbol><symbol id=\"p-pencil\" viewBox=\"0 0 40 40\"><path d=\"M7 33 L9.2 26.4 L27.8 7.6 C29 6.5 30.8 6.6 31.9 7.8 L32.4 8.3 C33.5 9.5 33.4 11.2 32.3 12.3 L13.6 30.9 Z M24.6 10.8 L29.3 15.4 M9.3 26.5 L13.5 30.8\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M4 36.5 C12 35.6 20 36.2 36 35.8\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/></symbol><symbol id=\"p-review\" viewBox=\"0 0 40 40\"><path d=\"M31.5 13 C28.8 8.4 23.6 5.8 18.3 6.6 C11 7.7 6 14.3 7 21.6 C8 28.8 14.7 33.9 21.9 32.9 C27 32.2 31 28.6 32.5 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/><path d=\"M32.6 5.6 L31.8 13.4 L24.2 12.4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M15 20 L19 24 L26 15.6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></symbol><symbol id=\"p-rest\" viewBox=\"0 0 40 40\"><path d=\"M9 33 C8.2 26 8.6 20 9.4 14.4 C9.7 12.6 12.3 12.8 12.3 14.6 L12.5 21 M12.5 21 L12.9 8.6 C13 6.7 15.8 6.8 15.8 8.7 L16 20 M16 20 L16.6 6.4 C16.7 4.5 19.6 4.6 19.5 6.5 L19.5 20 M19.5 20 L20.3 8.2 C20.4 6.4 23.2 6.6 23.1 8.4 L22.7 23 C25 20 27.2 18 29.4 17.8 C31.2 17.7 31.8 19.6 30.6 20.8 C27 24.8 24.6 30 22.6 34.4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></symbol><symbol id=\"p-cal\" viewBox=\"0 0 40 40\"><path d=\"M6.4 10.2 C15 9.6 25 9.8 33.6 10.3 L33.2 34 C24.6 34.4 15 34.3 6.8 33.8 Z M6.6 16.6 L33.4 16.8 M13 6 L13.2 12.6 M27 6 L26.8 12.6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><circle cx=\"14\" cy=\"23.4\" r=\"2.6\" fill=\"currentColor\"/></symbol><symbol id=\"p-plug\" viewBox=\"0 0 40 40\"><path d=\"M9 21.6 L15.4 15.2 L21 20.8 L14.6 27.2 C13 28.8 10.6 28.8 9 27.2 C7.4 25.6 7.4 23.2 9 21.6 Z M12 18.6 L7.6 14.2 M18 24.6 L22.4 29 M8.4 28 L4.6 31.8\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M24.4 17.4 L28.6 13.2 M27.4 20.4 L31.6 16.2 M25 15 L31 21 C32.4 22.4 34.4 22.4 35.6 21 M25 15 C23.6 13.6 23.6 11.6 25 10.4 L29.6 5.8\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></symbol><symbol id=\"p-sheet\" viewBox=\"0 0 40 40\"><path d=\"M8 5.6 C15 5.2 22 5.4 26.6 5.6 L32.4 11.4 L32 34.6 C24 35 16 34.8 8.4 34.4 Z M26.6 5.6 L26.4 11.6 L32.4 11.4 M13 18 H27 M13 23 H27 M13 28 H21\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></symbol><symbol id=\"p-speak\" viewBox=\"0 0 40 40\"><path d=\"M6 15.4 L12.6 15.2 L21 8 L21.2 32 L12.6 24.8 L6.2 24.6 Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/><path d=\"M26 14.4 C28.6 17.6 28.6 22.4 26 25.6 M30 10.4 C35 15.6 35 24.4 30 29.6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/></symbol><symbol id=\"p-phone\" viewBox=\"0 0 40 40\"><path d=\"M10.4 5.6 L15.8 5.4 L18.2 13 L14.4 16 C16.4 20.6 19.4 23.6 24 25.6 L27 21.8 L34.6 24.2 L34.4 29.6 C34.2 32.6 31.6 34.8 28.6 34.4 C17.4 33 7 22.6 5.6 11.4 C5.2 8.4 7.4 5.8 10.4 5.6 Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/></symbol><symbol id=\"p-hold\" viewBox=\"0 0 64 64\"><g stroke=\"#1C2230\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 17 C22 14.6 31 14.4 38 17.6 L46 21 L46 45 L38 47.6 C30 50.4 21 50 14 47.4\" fill=\"#FFFFFF\"/><path d=\"M46 19.4 L60 19.4 L60 46.6 L46 46.6 Z\" fill=\"var(--blue)\"/><path d=\"M33 22.6 C25.6 21.4 17 21.8 9.8 24.2 C6.2 25.4 6.8 30.4 10.6 30.4 C17.6 30.4 25.6 29.6 33.4 30.4\" fill=\"#FFFFFF\"/><path d=\"M14 36.2 C19 36.6 24 36.6 28.6 36\" fill=\"none\"/><path d=\"M14 41.6 C19 42 23.6 42 27.6 41.4\" fill=\"none\"/></g></symbol>";

/** Shared patterns and symbols. Rendered once in Layout. */
export function SpriteDefs() {
  return <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: SPRITE }} />;
}

export type MarkState = "gap" | "root" | "shaky" | "solid" | "unknown";
export type PartState = MarkState | "now" | "socket" | "held" | "closed";

const MARK_OF: Record<PartState, MarkState> = {
  gap: "gap", root: "root", shaky: "shaky", solid: "solid", unknown: "unknown",
  closed: "solid", now: "unknown", socket: "unknown", held: "unknown",
};

/** Mastery mark: each state has its own shape and pattern (works in greyscale). */
export function Mark({ state, size = 20, label }: { state: PartState; size?: number; label?: string }) {
  return (
    <svg className="mk" style={{ width: size, height: size }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <use href={`#m-${MARK_OF[state]}`} />
    </svg>
  );
}

export type PictName = "point" | "pencil" | "review" | "rest" | "cal" | "plug" | "sheet" | "speak" | "phone";

/** Pen-line pictogram (viewBox 0 0 40 40), stroke follows currentColor. */
export function Pict({ name, className, style }: { name: PictName; className?: string; style?: CSSProperties }) {
  return (
    <svg className={className} style={style} viewBox="0 0 40 40" aria-hidden="true">
      <use href={`#p-${name}`} />
    </svg>
  );
}

/** Round "закрыто" stamp, pressed once (220ms). */
export function Stamp({ press = true, delay = 0, style }: { press?: boolean; delay?: number; style?: CSSProperties }) {
  const { t } = useT();
  const s: CSSProperties = press ? { animationDelay: delay ? `${delay}ms` : undefined } : { animation: "none" };
  return (
    <svg className="stamp press" viewBox="0 0 80 80" aria-hidden="true" style={{ ...s, ...style }}>
      <circle cx="40" cy="40" r="34" fill="var(--card)" fillOpacity=".001" stroke="var(--blue)" strokeWidth="3" />
      <circle cx="40" cy="40" r="27.5" fill="none" stroke="var(--blue)" strokeWidth="1.4" />
      <path d="M28 33 L36 41 L53 23" fill="none" stroke="var(--blue)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <text x="40" y="58" textAnchor="middle">{t("stamp")}</text>
    </svg>
  );
}

/** The hand that holds a part: the tag's right edge sits at x = 14 in its 64×64 box. */
export function HandHolds() {
  return (
    <svg className="hand" viewBox="0 0 64 64" aria-hidden="true">
      <use href="#p-hold" />
    </svg>
  );
}

/** Kópir wordmark drawing (logo-bridge.svg). */
export function Logo() {
  return (
    <svg viewBox="0 0 34 22" aria-hidden="true">
      <path d="M2 19 C10 6.4 24 6.4 32 19" fill="none" stroke="var(--blue)" strokeWidth="3" strokeLinecap="round" />
      <path d="M9 11.6 L9 19.4 M17 8.6 L17 19.6 M25 11.6 L25 19.4" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
      <path d="M1 20.4 H33" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

const MOUTHS = ["M13.5 27 C17 24.6 23 24.6 26.5 27", "M13 26 C17 24 23 24 27 26", "M13 25 H27", "M13 24 C17 26.5 23 26.5 27 24", "M12 23 C16 29 24 29 28 23"];

/** Drawn face 1–5 (face-N.svg). Face 1 is tired (drooping lids), not angry. */
export function Face({ n }: { n: 1 | 2 | 3 | 4 | 5 }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" fill="none">
      <path d="M20 4.5 C29 4.5 35.5 11 35.5 20 C35.5 29 29 35.5 20 35.5 C11 35.5 4.5 29 4.5 20 C4.5 11 11 4.5 20 4.5 Z" stroke="currentColor" strokeWidth="2" />
      {n === 1 ? (
        <path d="M11.5 17.6 C13 19.4 16 19.4 17.5 17.6 M22.5 17.6 C24 19.4 27 19.4 28.5 17.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      ) : (
        <>
          <circle cx="14.5" cy="18" r="1.8" fill="currentColor" />
          <circle cx="25.5" cy="18" r="1.8" fill="currentColor" />
        </>
      )}
      <path d={MOUTHS[n - 1]} stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Part letter circle. */
export function Letter({ id, small }: { id: string; small?: boolean }) {
  return (
    <span className="part" style={small ? { width: 20, height: 20, fontSize: 11 } : undefined} aria-hidden="true">
      {topicById(id).letter}
    </span>
  );
}

// Soft hyphens for long words, so 15px labels wrap inside a 2-column grid at 360px.
const SOFT: Record<string, string> = {
  Отрицательные: "Отрица­тельные",
  Интерпретировать: "Интерпре­тировать",
  неравенства: "нера­венства",
  теңсіздіктер: "теңсіз­діктер",
  Прогрессиялар: "Прогрес­сиялар",
  Пропорциялар: "Пропор­циялар",
  диаграммалар: "диаграм­малар",
  inequalities: "inequa­lities",
  Percentages: "Percen­tages",
};
export const soft = (s: string) => s.replace(/\p{L}{11,}/gu, (w) => SOFT[w] || w);

/** Topic title in the active language, with soft hyphens. */
export function useTopicName() {
  const { lang } = useT();
  return (id: string) => soft(tr(topicById(id).title, lang));
}

type PartTagProps = {
  onHighlight?: (id?: string) => void;
  onFocusTopic?: (id?: string) => void;
  id: string;
  state: PartState;
  sub: string;
  className?: string;
  style?: CSSProperties;
  /** false = not wired (e.g. the held copy in the hand). */
  wire?: boolean;
  onPick?: () => void;
  label?: string;
};

/** A lettered kit part: letter circle, name, then mark + grade + state word. */
export function PartTag({ id, state, sub, className = "", style, wire = true, onPick, label, onHighlight, onFocusTopic }: PartTagProps) {
  const name = useTopicName();
  const cls = `pt ${state === "closed" ? "solid closed" : state}${onPick ? " pick" : ""} ${className}`.trim();
  const onKey = (e: KeyboardEvent) => {
    if (onPick && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      onPick();
    }
  };
  return (
    <div
      className={cls}
      onPointerEnter={e => { if (e.pointerType === "mouse") onHighlight?.(id); }}
      onPointerLeave={() => onHighlight?.()}
      onFocus={() => onFocusTopic?.(id)}
      onBlur={() => onFocusTopic?.()}
      style={style}
      data-id={wire ? id : undefined}
      role={onPick ? "button" : wire ? "listitem" : "presentation"}
      tabIndex={onPick ? 0 : undefined}
      onClick={onPick}
      onKeyDown={onPick ? onKey : undefined}
      aria-label={label}
    >
      <div className="pt-n">
        <span className="part">{topicById(id).letter}</span>
        <span>{name(id)}</span>
      </div>
      <div className="pt-s">
        <Mark state={state} />
        <span>{sub}</span>
      </div>
    </div>
  );
}

// ── connector layer ───────────────────────────────────────────
export type Edge = { lo: string; hi: string; broken?: boolean; dim?: boolean; anim?: boolean };

const NS = "http://www.w3.org/2000/svg";
type Pt = [number, number];
const bez = (p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt => {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
};
const poly = (pts: Pt[]) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");

/** Box of `el` relative to `wrap`, from offsets (ignores transforms of entering parts). */
function box(el: HTMLElement, wrap: HTMLElement) {
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== wrap) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

function draw(wrap: HTMLElement, svg: SVGSVGElement, all: Edge[], animate: boolean): () => void {
  svg.innerHTML = "";
  svg.setAttribute("viewBox", `0 0 ${wrap.offsetWidth} ${wrap.offsetHeight}`);
  const get = (id: string) => {
    const el = wrap.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`);
    return el && el.offsetParent ? el : null;
  };
  const edges = all.filter((e) => get(e.lo) && get(e.hi));
  const tops: Record<string, Edge[]> = {};
  const bots: Record<string, Edge[]> = {};
  edges.forEach((e) => {
    (tops[e.lo] ||= []).push(e);
    (bots[e.hi] ||= []).push(e);
  });
  const cx = (id: string) => {
    const b = box(get(id)!, wrap);
    return b.x + b.w / 2;
  };
  const slot = (list: Edge[], id: string, e: Edge, other: "lo" | "hi") => {
    list.sort((a, b) => cx(a[other]) - cx(b[other]));
    const r = box(get(id)!, wrap);
    const n = list.length;
    const i = list.indexOf(e);
    const span = Math.min(r.w * 0.5, n * 34);
    return r.x + r.w / 2 - span / 2 + (span * (i + 1)) / (n + 1);
  };
  const groups: { g: SVGGElement; anim: boolean }[] = [];
  edges.forEach((e) => {
    const rl = box(get(e.lo)!, wrap);
    const rh = box(get(e.hi)!, wrap);
    const p0: Pt = [slot(tops[e.lo], e.lo, e, "hi"), rl.y - 1];
    const p3: Pt = [slot(bots[e.hi], e.hi, e, "lo"), rh.y + rh.h + 3];
    const my = (p0[1] + p3[1]) / 2;
    const p1: Pt = [p0[0], my];
    const p2: Pt = [p3[0], my];
    const seg = (a: number, b: number) => Array.from({ length: 15 }, (_, k) => bez(p0, p1, p2, p3, a + ((b - a) * k) / 14));
    const g = document.createElementNS(NS, "g");
    const path = (d: string, cls: string, len = true) => {
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", d);
      if (len) p.setAttribute("pathLength", "1");
      p.setAttribute("class", cls);
      g.appendChild(p);
    };
    if (e.dim) {
      path(poly(seg(0, 1)), "w dim", false);
      svg.appendChild(g);
      return;
    }
    (e.broken ? [seg(0, 0.34), seg(0.66, 1)] : [seg(0, 1)]).forEach((ps) => path(poly(ps), "w"));
    path(`M${p3[0] - 6} ${p3[1] + 8} L${p3[0]} ${p3[1] + 1} L${p3[0] + 6} ${p3[1] + 8}`, "ah", false);
    if (e.broken) {
      const m = bez(p0, p1, p2, p3, 0.5);
      path(
        `M${m[0] - 11} ${m[1] - 8} L${m[0] + 1} ${m[1] - 1} L${m[0] - 6} ${m[1] + 2} L${m[0] + 7} ${m[1] + 9} L${m[0] + 2} ${m[1] + 3} L${m[0] + 11} ${m[1] + 5}`,
        "brk"
      );
    }
    svg.appendChild(g);
    groups.push({ g, anim: animate && !!e.anim });
  });
  const on = (g: SVGGElement) => Array.from(g.children).forEach((c) => c.classList.add("on"));
  groups.forEach(({ g, anim }) => {
    if (!anim) {
      Array.from(g.children).forEach((c) => ((c as SVGElement).style.transition = "none"));
      on(g);
    }
  });
  if (groups.some((x) => x.anim)) return afterPaint(() => groups.forEach(({ g, anim }) => anim && on(g)));
  return () => {};
}

/** SVG connector layer over an HTML grid of part tags. Place it first inside a `.wired` box.
 *  Cubic from the prerequisite's top to the dependent's bottom, chevron at the dependent end.
 *  Broken edges get the vermilion zig-zag; untested edges are dashed. Redraws on resize. */
export function Wires({ edges }: { edges: Edge[] }) {
  const ref = useRef<SVGSVGElement>(null);
  const key = JSON.stringify(edges);
  useLayoutEffect(() => {
    const svg = ref.current;
    const wrap = svg?.parentElement;
    if (!svg || !wrap) return;
    let cancel = draw(wrap, svg, edges, true);
    let w = wrap.offsetWidth;
    let h = wrap.offsetHeight;
    const redraw = () => {
      cancel();
      w = wrap.offsetWidth;
      h = wrap.offsetHeight;
      cancel = draw(wrap, svg, edges, false);
    };
    const ro = new ResizeObserver(() => {
      if (wrap.offsetWidth !== w || wrap.offsetHeight !== h) redraw();
    });
    ro.observe(wrap);
    // Label widths change when the web font arrives.
    let alive = true;
    if (document.fonts && document.fonts.status !== "loaded") void document.fonts.ready.then(() => alive && redraw());
    return () => {
      alive = false;
      ro.disconnect();
      cancel();
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return <svg className="wires" ref={ref} aria-hidden="true" />;
}
