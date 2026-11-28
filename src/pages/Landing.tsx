import { Link } from "react-router-dom";
import { useT } from "../i18n";
import { useStore } from "../lib/store";

function HeroArt() {
  // A small "bridge" of knowledge nodes: the broken plank is the root gap.
  const nodes = [
    { x: 30, y: 150, c: "solid" }, { x: 95, y: 112, c: "gap" }, { x: 160, y: 88, c: "shaky" },
    { x: 225, y: 80, c: "shaky" }, { x: 290, y: 88, c: "solid" }, { x: 355, y: 112, c: "solid" }, { x: 420, y: 150, c: "solid" },
  ];
  return (
    <svg className="hero-art" viewBox="0 0 450 210" aria-hidden="true">
      <path d="M10 170 Q225 30 440 170" className="arc" />
      {nodes.map((n, i) => (
        <g key={i}>
          <line x1={n.x} y1={n.y} x2={n.x} y2={190} className="pillar" />
          <circle cx={n.x} cy={n.y} r={i === 1 ? 15 : 11} className={`dot dot-${n.c} ${i === 1 ? "pulse" : ""}`} />
        </g>
      ))}
      <line x1="0" y1="190" x2="450" y2="190" className="ground" />
      <text x="95" y="80" textAnchor="middle" className="art-label">7 кл · дроби</text>
      <text x="420" y="122" textAnchor="middle" className="art-label">ЕНТ</text>
    </svg>
  );
}

export function Landing() {
  const { t } = useT();
  const hasProfile = useStore((s) => !!s.profile);
  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-copy">
          <span className="kicker">{t("heroKicker")}</span>
          <h1>{t("heroTitle")}</h1>
          <p className="lead">{t("heroText")}</p>
          <div className="row">
            <Link to={hasProfile ? "/diagnostic" : "/start"} className="btn btn-primary btn-lg">{t("ctaDiag")}</Link>
            <Link to={hasProfile ? "/plan" : "/start"} className="btn btn-ghost btn-lg">{t("ctaStart")}</Link>
            <Link to="/teacher" className="link-quiet">{t("ctaTeacher")} →</Link>
          </div>
        </div>
        <HeroArt />
      </section>

      <section className="stats">
        <div className="stat"><b>36%</b><span>{t("stat1")}</span></div>
        <div className="stat"><b>26%</b><span>{t("stat2")}</span></div>
        <div className="stat"><b>22–37</b><span>{t("stat3")}</span></div>
      </section>

      <section>
        <h2>{t("howTitle")}</h2>
        <div className="grid4">
          {([["01", "how1t", "how1"], ["02", "how2t", "how2"], ["03", "how3t", "how3"], ["04", "how4t", "how4"]] as const).map(([n, a, b]) => (
            <article key={n} className="card how">
              <span className="how-n">{n}</span>
              <h3>{t(a)}</h3>
              <p className="muted">{t(b)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="card offline-band">
        <div className="offline-icon" aria-hidden="true">
          <svg viewBox="0 0 48 48" width="44" height="44"><path d="M6 18a26 26 0 0 1 36 0M12 25a17 17 0 0 1 24 0M18 32a8 8 0 0 1 12 0" stroke="currentColor" strokeWidth="3.2" fill="none" strokeLinecap="round"/><circle cx="24" cy="38" r="3" fill="currentColor"/><line x1="8" y1="8" x2="40" y2="42" stroke="var(--gap)" strokeWidth="3.2" strokeLinecap="round"/></svg>
        </div>
        <div>
          <h2>{t("offlineTitle")}</h2>
          <p className="muted">{t("offlineText")}</p>
        </div>
      </section>
    </div>
  );
}
