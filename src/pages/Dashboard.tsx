import { Link } from "react-router-dom";
import { TOPICS, topicById } from "../data/graph";
import { useT } from "../i18n";
import { levelOf, masteryPct } from "../lib/mastery";
import { buildPlan, daysUntil } from "../lib/plan";
import { resetAll, todayISO, useStore } from "../lib/store";
import { WellbeingCheck } from "../components/WellbeingCheck";
import { Mark, useTopicName, type PartState } from "../components/Fx";

export function Dashboard() {
  const { t, f, lang } = useT();
  const name = useTopicName();
  const s = useStore((x) => x);
  if (!s.profile) {
    return (
      <section className="sheet">
        <div className="wrap">
          <ol className="rail">
            <li className="step">
              <span className="num now">1</span>
              <div className="panel active">
                <p>{t("noProfile")}</p>
                <div className="btns">
                  <Link to="/start" className="btn btn-primary">{t("ctaStart")}</Link>
                </div>
              </div>
            </li>
          </ol>
        </div>
      </section>
    );
  }
  const tested = TOPICS.filter((tp) => s.theta[tp.id] !== undefined);
  const weak = tested.filter((tp) => levelOf(s.theta[tp.id]) === "gap").sort((a, b) => s.theta[a.id] - s.theta[b.id]);
  const solved = s.answers.filter((a) => a.correct).length;
  const left = daysUntil(s.profile.examDate);
  // Class goal: demo class already closed 31; this device adds its own closed gaps.
  const classClosed = Math.min(50, 31 + s.closedGaps.length);
  // Root-gap numbers come from the diagnostic, so they always agree with its result.
  const roots = s.diagnostic?.rootGaps ?? [];
  const rootsClosed = roots.filter((r) => s.closedGaps.includes(r));
  const openRoot = roots.find((r) => !s.closedGaps.includes(r));
  const rootLabel = (id: string) => `${topicById(id).letter} ${name(id)}`;
  const nextRev = s.diagnostic
    ? buildPlan(s)
        .filter((d) => d.date > todayISO())
        .flatMap((d) => d.items.filter((i) => i.type === "review").map((i) => ({ date: d.date, id: i.topicId })))[0]
    : undefined;
  const locale = lang === "kk" ? "kk-KZ" : lang === "en" ? "en-GB" : "ru-RU";
  const stateOf = (id: string): PartState => {
    if (roots.includes(id) && !s.closedGaps.includes(id)) return "root";
    return levelOf(s.theta[id]);
  };

  return (
    <section className="sheet" aria-labelledby="h6d">
      <div className="wrap">
        <div className="sheet-head">
          <span className="sheet-no">{f("sheet", { n: 6 })}</span>
          <h1 id="h6d">
            {t("meTitle")} · {s.profile.name}
          </h1>
        </div>
        <div className="spread">
          <div className="page-l act">
            <div className="tally">
              <div>
                <b>{left === null ? "—" : left}</b>
                <span>{t("daysLeft")}</span>
              </div>
              <div>
                <b>{solved}</b>
                <span>{t("solved")}</span>
              </div>
              <div className="closedcell">
                <b>
                  {rootsClosed.length}
                  <small> / {roots.length}</small>
                </b>
                <span>{t("closed")}</span>
              </div>
              <div>
                <b style={{ fontSize: 28, lineHeight: "36px" }}>
                  {nextRev ? new Date(nextRev.date).toLocaleDateString(locale, { weekday: "short", day: "numeric" }) : "—"}
                </b>
                <span>{nextRev ? f("nextReview", { t: name(nextRev.id) }) : f("nextReview", { t: "—" })}</span>
              </div>
            </div>
            {roots.length > 0 && (
              <div className="rootline">
                <svg aria-hidden="true">
                  <use href={openRoot ? "#m-root" : "#m-solid"} />
                </svg>
                <p>
                  {openRoot
                    ? f("rootLineOpen", { t: roots.filter((r) => !s.closedGaps.includes(r)).map(rootLabel).join(", ") })
                    : f("rootLineClosed", { t: roots.map(rootLabel).join(", ") })}
                </p>
              </div>
            )}
            <div className="panel flat" style={{ marginTop: 16 }}>
              <p className="cap">{t("classGoal")}</p>
              <div className="bar" style={{ marginTop: 8 }} role="img" aria-label={`${classClosed} / 50`}>
                <i className="fill-solid" style={{ width: `${(classClosed / 50) * 100}%` }} />
              </div>
              <p className="small muted" style={{ marginTop: 6 }}>
                {classClosed} / 50 · {t("noRank")}
              </p>
            </div>
            <div className="panel flat" style={{ marginTop: 16 }}>
              <WellbeingCheck />
            </div>
          </div>
          <div className="page-r">
            <p className="cap">{t("progress")}</p>
            {tested.length === 0 ? (
              <p className="muted">{t("needDiag")}</p>
            ) : (
              <ul className="prog">
                {tested.map((tp) => {
                  const m = masteryPct(s.theta[tp.id]);
                  const lvl = levelOf(s.theta[tp.id]);
                  const st = stateOf(tp.id);
                  return (
                    <li key={tp.id}>
                      <Link to={`/practice/${tp.id}`}>
                        <span className="part">{tp.letter}</span>
                        <span>{name(tp.id)}</span>
                      </Link>
                      <div className="bar">
                        <i className={`fill-${lvl === "unknown" ? "shaky" : lvl}`} style={{ width: `${m}%` }} />
                      </div>
                      <small>{m}%</small>
                      <Mark state={st} label={t(st === "root" ? "lvl_root" : (`lvl_${lvl}` as const))} />
                    </li>
                  );
                })}
              </ul>
            )}
            {roots.length > 0 && <p className="small muted" style={{ marginTop: 10 }}>{t("gapsNote")}</p>}
            <p className="cap" style={{ marginTop: 20 }}>{t("weakSpots")}</p>
            {weak.length === 0 ? (
              <p className="muted small">{t("noneYet")}</p>
            ) : (
              <div className="chips" style={{ marginTop: 6 }}>
                {weak.map((tp) => (
                  <Link key={tp.id} to={`/practice/${tp.id}`} className={`chip ${roots.includes(tp.id) ? "root" : ""}`}>
                    <span className="part">{tp.letter}</span>
                    {name(tp.id)}
                  </Link>
                ))}
              </div>
            )}
            <div className="btns" style={{ marginTop: 24 }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  if (confirm(t("resetData") + "?")) resetAll();
                }}
              >
                {t("resetData")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
