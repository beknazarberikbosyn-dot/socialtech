import { Link } from "react-router-dom";
import { TOPICS, topicById, tr } from "../data/graph";
import { useT } from "../i18n";
import { levelOf, masteryPct } from "../lib/mastery";
import { daysUntil } from "../lib/plan";
import { resetAll, useStore } from "../lib/store";
import { WellbeingCheck } from "../components/WellbeingCheck";
import { CountUp } from "../components/Fx";

function streakOf(dates: string[]) {
  const set = new Set(dates.map((d) => d.slice(0, 10)));
  let n = 0;
  const d = new Date();
  while (set.has(d.toISOString().slice(0, 10))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function Dashboard() {
  const { t, lang } = useT();
  const s = useStore((x) => x);
  if (!s.profile) {
    return (
      <div className="narrow stack">
        <p className="card">{t("noProfile")}</p>
        <Link to="/start" className="btn btn-primary">{t("ctaStart")}</Link>
      </div>
    );
  }
  const tested = TOPICS.filter((tp) => s.theta[tp.id] !== undefined);
  const weak = tested.filter((tp) => levelOf(s.theta[tp.id]) === "gap").sort((a, b) => s.theta[a.id] - s.theta[b.id]);
  const solved = s.answers.filter((a) => a.correct).length;
  const streak = streakOf(s.answers.map((a) => a.at));
  const left = daysUntil(s.profile.examDate);
  // Class goal: demo class already closed 31; this device adds its own closed gaps.
  const classClosed = Math.min(50, 31 + s.closedGaps.length);

  return (
    <div className="stack">
      <h1>
        {t("meTitle")} · <span className="accent">{s.profile.name}</span>
      </h1>
      <div className="kpis">
        <div className="kpi tilt k1" data-reveal style={{ ["--i" as string]: 0 }}><span className="kpi-ico">⏳</span><b>{left === null ? "—" : <CountUp value={left} />}</b><span>{t("daysLeft")}</span></div>
        <div className="kpi tilt k2" data-reveal style={{ ["--i" as string]: 1 }}><span className="kpi-ico flame">🔥</span><b><CountUp value={streak} /></b><span>{t("streak")}</span></div>
        <div className="kpi tilt k3" data-reveal style={{ ["--i" as string]: 2 }}><span className="kpi-ico">✓</span><b><CountUp value={solved} /></b><span>{t("solved")}</span></div>
        <div className="kpi tilt k4" data-reveal style={{ ["--i" as string]: 3 }}><span className="kpi-ico">🎯</span><b><CountUp value={s.profile.targetScore} /></b><span>{t("targetScore")}</span></div>
      </div>

      <div className="grid2">
        <section className="card">
          <h3>{t("progress")}</h3>
          {tested.length === 0 ? (
            <p className="muted">{t("needDiag")}</p>
          ) : (
            <ul className="progress-list">
              {tested.map((tp, i) => {
                const m = masteryPct(s.theta[tp.id]);
                return (
                  <li key={tp.id} data-reveal style={{ ["--i" as string]: i }}>
                    <Link to={`/practice/${tp.id}`}>{tr(tp.title, lang)}</Link>
                    <div className={`bar bar-${levelOf(s.theta[tp.id])}`}><i style={{ width: `${m}%` }} /></div>
                    <small>{m}%</small>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <div className="stack">
          <section className="card">
            <h3>{t("weakSpots")}</h3>
            {weak.length === 0 ? (
              <p className="muted">—</p>
            ) : (
              <div className="chips">
                {weak.map((tp) => (
                  <Link key={tp.id} to={`/practice/${tp.id}`} className={`chip ${s.diagnostic?.rootGaps.includes(tp.id) ? "chip-root" : ""}`}>
                    {tr(topicById(tp.id).title, lang)}
                  </Link>
                ))}
              </div>
            )}
          </section>
          <section className="card">
            <h3>{t("classGoal")}</h3>
            <div className="bar bar-goal"><i style={{ width: `${(classClosed / 50) * 100}%` }} /></div>
            <p className="muted small"><CountUp value={classClosed} /> / 50</p>
          </section>
          <WellbeingCheck />
        </div>
      </div>
      <button
        className="btn btn-ghost btn-sm self-start"
        onClick={() => {
          if (confirm(t("resetData") + "?")) resetAll();
        }}
      >
        {t("resetData")}
      </button>
    </div>
  );
}
