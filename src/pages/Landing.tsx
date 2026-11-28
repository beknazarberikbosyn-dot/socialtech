import { Link } from "react-router-dom";
import { useT, type Key } from "../i18n";
import { useStore } from "../lib/store";
import { CountUp, Ornament } from "../components/Fx";
import { prefersReducedMotion } from "../lib/fx";

const HIGHLIGHT = { ru: "корень", kk: "түбірін", en: "root" } as const;

const CONTEXTS: { icon: string; ru: string; kk: string; en: string }[] = [
  { icon: "🚌", ru: "расписание автобуса", kk: "автобус кестесі", en: "bus timetable" },
  { icon: "🌾", ru: "урожай пшеницы", kk: "бидай өнімі", en: "wheat harvest" },
  { icon: "💡", ru: "тариф на свет", kk: "жарық тарифі", en: "electricity tariff" },
  { icon: "🧺", ru: "цены на базаре", kk: "базардағы баға", en: "bazaar prices" },
  { icon: "🥛", ru: "надой молока", kk: "сүт сауу", en: "milk yield" },
  { icon: "🗺️", ru: "масштаб карты", kk: "карта масштабы", en: "map scale" },
  { icon: "🧪", ru: "инструкция к удобрению", kk: "тыңайтқыш нұсқаулығы", en: "fertilizer label" },
  { icon: "🏷️", ru: "скидка на куртку", kk: "күртеге жеңілдік", en: "jacket discount" },
];

function HeroArt() {
  const { t } = useT();
  const calm = prefersReducedMotion();
  const nodes = [
    { x: 40, y: 196, c: "solid" }, { x: 112, y: 150, c: "gap" }, { x: 184, y: 122, c: "shaky" },
    { x: 256, y: 112, c: "shaky" }, { x: 328, y: 122, c: "solid" }, { x: 400, y: 150, c: "solid" }, { x: 472, y: 196, c: "solid" },
  ];
  const arc = "M20 214 Q256 18 492 214";
  return (
    <div className="hero-art tilt glow">
      <svg viewBox="0 0 512 268" role="img" aria-label="Kópir bridge">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--sky-1)" />
            <stop offset="0.65" stopColor="var(--sky-2)" />
            <stop offset="1" stopColor="var(--sky-3)" />
          </linearGradient>
          <linearGradient id="arcGrad" x1="0" x2="1">
            <stop offset="0" stopColor="#14b8a6" />
            <stop offset="0.5" stopColor="#f59e0b" />
            <stop offset="1" stopColor="#fb7185" />
          </linearGradient>
          <radialGradient id="sun">
            <stop offset="0" stopColor="#fff7d6" />
            <stop offset="0.6" stopColor="#fbbf24" />
            <stop offset="1" stopColor="#fbbf24" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="512" height="268" fill="url(#sky)" />
        <g className="par par-1">
          <circle cx="380" cy="92" r="70" fill="url(#sun)" className="sun" />
        </g>
        <g className="par par-2">
          <path d="M0 215 L70 160 L120 190 L190 128 L260 185 L320 150 L400 196 L470 155 L512 180 V300 H0Z" className="mtn mtn-far" />
        </g>
        <g className="par par-3">
          <path d="M0 238 C80 210 150 228 230 214 C320 198 400 230 512 212 V300 H0Z" className="mtn mtn-near" />
        </g>
        <path d={arc} className="arc" pathLength={1} />
        {nodes.map((n, i) => (
          <g key={i} style={{ ["--i" as string]: i }}>
            <line x1={n.x} y1={n.y} x2={n.x} y2={244} className="pillar" />
            {i === 1 && (
              <>
                <circle cx={n.x} cy={n.y} r="16" className="ring" />
                <circle cx={n.x} cy={n.y} r="16" className="ring ring-2" />
              </>
            )}
            <circle cx={n.x} cy={n.y} r={i === 1 ? 14 : 10} className={`dot dot-${n.c}`} />
          </g>
        ))}
        {!calm && (
          <circle r="5" className="spark-dot-run">
            <animateMotion dur="4.5s" repeatCount="indefinite" path={arc} keyPoints="1;0" keyTimes="0;1" calcMode="linear" />
          </circle>
        )}
        <rect x="0" y="244" width="512" height="24" className="ground" />
        <path d="M0 244 H512" className="ground-line" />
      </svg>
      <span className="float-chip chip-a">● {t("artRoot")}</span>
      <span className="float-chip chip-b">θ = 0.62 → 0.81</span>
      <span className="float-chip chip-c">★ {t("artScore")}</span>
    </div>
  );
}

function Title() {
  const { t, lang } = useT();
  const title = t("heroTitle");
  const hl = HIGHLIGHT[lang];
  const i = title.indexOf(hl);
  if (i < 0) return <h1>{title}</h1>;
  return (
    <h1>
      {title.slice(0, i)}
      <span className="hl">
        {hl}
        <svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true">
          <path d="M3 14 C40 4 80 18 120 9 S180 6 197 11" pathLength={1} />
        </svg>
      </span>
      {title.slice(i + hl.length)}
    </h1>
  );
}

const ICONS: Record<string, JSX.Element> = {
  "01": <path d="M6 18 L12 6 L18 18 M9 13 H15" />,
  "02": <path d="M5 7 H19 M5 12 H15 M5 17 H11 M17 15 L19 17 L23 13" />,
  "03": <path d="M5 6 H19 V15 H11 L7 19 V15 H5 Z M9 10 H15" />,
  "04": <path d="M5 5 H9 V9 H5Z M11 5 H15 V9 H11Z M17 5 H21 V9 H17Z M5 11 H9 V15 H5Z M11 11 H15 V15 H11Z M5 17 H9 V21 H5Z" />,
};

export function Landing() {
  const { t, lang } = useT();
  const hasProfile = useStore((s) => !!s.profile);
  const startTo = hasProfile ? "/diagnostic" : "/start";
  const how: [string, Key, Key][] = [
    ["01", "how1t", "how1"],
    ["02", "how2t", "how2"],
    ["03", "how3t", "how3"],
    ["04", "how4t", "how4"],
  ];

  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-copy">
          <span className="kicker">
            <span className="live-dot" /> {t("heroKicker")}
          </span>
          <Title />
          <p className="lead">{t("heroText")}</p>
          <div className="row">
            <Link to={startTo} className="btn btn-primary btn-lg btn-arrow">
              {t("ctaDiag")} <span aria-hidden="true">→</span>
            </Link>
            <Link to={hasProfile ? "/plan" : "/start"} className="btn btn-ghost btn-lg">{t("ctaStart")}</Link>
          </div>
          <div className="trust">
            <Ornament size={22} /> {t("heroTrust")} ·{" "}
            <Link to="/teacher" className="link-quiet">{t("ctaTeacher")} →</Link>
          </div>
        </div>
        <HeroArt />
      </section>

      <section className="stats" data-reveal>
        <div className="stat tilt"><b><CountUp value={36} />%</b><span>{t("stat1")}</span></div>
        <div className="stat tilt"><b><CountUp value={26} />%</b><span>{t("stat2")}</span></div>
        <div className="stat tilt"><b><CountUp value={22} />–<CountUp value={37} /></b><span>{t("stat3")}</span></div>
      </section>

      <section className="marquee-wrap" data-reveal aria-label={t("marqueeTitle")}>
        <p className="marquee-title">{t("marqueeTitle")}</p>
        <div className="marquee">
          <div className="marquee-track">
            {[...CONTEXTS, ...CONTEXTS].map((c, i) => (
              <span key={i} className="ctx-chip" aria-hidden={i >= CONTEXTS.length}>
                <span className="ctx-icon">{c.icon}</span> {c[lang]}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section>
        <h2 data-reveal>{t("howTitle")}</h2>
        <div className="grid4">
          {how.map(([n, a, b], i) => (
            <article key={n} className={`card how tilt how-${n}`} data-reveal style={{ ["--i" as string]: i }}>
              <span className="how-n">{n}</span>
              <span className="how-icon">
                <svg viewBox="0 0 26 26" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {ICONS[n]}
                </svg>
              </span>
              <h3>{t(a)}</h3>
              <p className="muted">{t(b)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="card offline-band glow" data-reveal>
        <div className="offline-icon" aria-hidden="true">
          <svg viewBox="0 0 48 48" width="56" height="56">
            <path className="wave w3" d="M6 18a26 26 0 0 1 36 0" />
            <path className="wave w2" d="M12 25a17 17 0 0 1 24 0" />
            <path className="wave w1" d="M18 32a8 8 0 0 1 12 0" />
            <circle cx="24" cy="38" r="3" fill="currentColor" />
            <line className="cross" x1="8" y1="8" x2="40" y2="42" pathLength={1} />
          </svg>
        </div>
        <div>
          <h2>{t("offlineTitle")}</h2>
          <p className="muted">{t("offlineText")}</p>
        </div>
      </section>

      <section className="final-cta" data-reveal>
        <span className="final-orn"><Ornament size={120} /></span>
        <div>
          <h2>{t("finalTitle")}</h2>
          <p>{t("finalText")}</p>
        </div>
        <Link to={startTo} className="btn btn-sun btn-lg btn-arrow">
          {t("ctaDiag")} <span aria-hidden="true">→</span>
        </Link>
      </section>
    </div>
  );
}
