import { Link } from "react-router-dom";
import { TOPICS, topicById } from "../data/graph";
import { errKey, localeOf, useT } from "../i18n";
import { checksOf, type Score } from "../lib/classroom";
import { masteryPct } from "../lib/mastery";
import { daysUntil } from "../lib/plan";
import { todayISO, resetAll, useLevels, useStore } from "../lib/store";
import { ApiError, leaveClass } from "../lib/sync";
import { retention, stepOf, isDue } from "../lib/study";
import { ClassPanel, Homework } from "../components/ClassPanel";
import { WellbeingCheck } from "../components/WellbeingCheck";
import { Mark, useTopicName, type PartState } from "../components/Fx";

export function Dashboard() {
  const { t, f, lang } = useT();
  const name = useTopicName();
  const s = useStore((x) => x);
  const levels = useLevels();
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
          <div className="mt">
            <ClassPanel />
          </div>
        </div>
      </section>
    );
  }
  const tested = TOPICS.filter((tp) => levels[tp.id] !== "unknown");
  const weak = tested.filter((tp) => levels[tp.id] === "gap");
  const solved = s.answers.filter((a) => a.correct).length;
  const left = daysUntil(s.profile.examDate);
  // Root-gap numbers come from the diagnostic, so they always agree with its result.
  const roots = s.diagnostic?.rootGaps ?? [];
  const rootsClosed = roots.filter((r) => s.closedGaps.includes(r));
  const openRoot = roots.find((r) => !s.closedGaps.includes(r));
  const rootLabel = (id: string) => `${topicById(id).letter} ${name(id)}`;
  // the real schedule of the topics, not a forecast
  const nextRev = Object.values(s.history)
    .filter((h) => h.nextReviewAt)
    .sort((a, b) => a.nextReviewAt!.localeCompare(b.nextReviewAt!))[0];
  const locale = localeOf(lang);
  const results = checksOf(s.answers);
  const retained = rootsClosed.filter(id => retention(results[id] ?? {}) === "retained");
  const checks = Object.entries(results).filter(([, c]) => c.control);
  const score = (x?: Score) => (x ? `${x.right}/${x.total}` : "—");
  const stateOf = (id: string): PartState => {
    if (roots.includes(id) && !s.closedGaps.includes(id)) return "root";
    return levels[id];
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
            <Homework />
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
                  {nextRev ? new Date(`${nextRev.nextReviewAt}T12:00`).toLocaleDateString(locale, { weekday: "short", day: "numeric" }) : "—"}
                </b>
                <span>{nextRev ? `${t(stepOf(nextRev) ?? "review")}: ${name(nextRev.topicId)}` : t("noReviews")}</span>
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
            <div className="mt">
              <ClassPanel key={s.membership ? "in" : "out"} />
            </div>
            {s.membership && s.classClosed !== null && (
              <div className="panel flat" style={{ marginTop: 16 }}>
                <p className="cap">{t("classGoal")}</p>
                <p className="step-title">{s.classClosed}</p>
                <p className="small muted">{t("noRank")}</p>
              </div>
            )}
            <div className="panel flat" style={{ marginTop: 16 }}>
              <WellbeingCheck />
            </div>
          </div>
          <div className="page-r">
            {roots.length > 0 && (
              <section className="panel flat">
                <h2 className="step-title">
                  {{ru:"Корневые темы, подтверждённые повторно",kk:"Қайта расталған негізгі тақырыптар",en:"Root topics confirmed on retest"}[lang]}
                  {" "}{retained.length}/{roots.length}
                </h2>
                <p className="small">
                  {{ru:"Нужны две проверки без подсказок, по 3 из 4 или лучше. Это не прогноз балла ЕНТ.",kk:"Екі тексерістің әрқайсысында көмексіз кемінде 4-тен 3 дұрыс жауап қажет. Бұл ҰБТ болжамы емес.",en:"Both checks require at least 3/4 without hints. This is not an exam prediction."}[lang]}
                </p>
                <ul>
                  {roots.map(id => {
                    const h = s.history[id];
                    const step = stepOf(h);
                    const test = step === "control" || (step === "delayed" && isDue(h, todayISO()));
                    const later = step === "delayed" && !test;
                    return (
                      <li key={id}>
                        {name(id)} · {retained.includes(id)
                          ? {ru:"Подтверждено",kk:"Расталды",en:"Confirmed"}[lang]
                          : later ? `${t("chDelayed")} · ${h.nextReviewAt}`
                          : <Link to={test ? `/check/${id}` : `/practice/${id}`}>
                              {test ? t(step === "control" ? "chControl" : "chDelayed") : t("practice")}
                            </Link>}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
            <p className="cap">{t("progress")}</p>
            {tested.length === 0 ? (
              <p className="muted">{t("needDiag")}</p>
            ) : (
              <ul className="prog">
                {tested.map((tp) => {
                  const m = masteryPct(s.theta[tp.id] ?? 0);
                  const lvl = levels[tp.id];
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
            {checks.length > 0 && (
              <>
                <p className="cap" style={{ marginTop: 20 }}>{t("threeChecks")}</p>
                <table className="checks">
                  <thead>
                    <tr>
                      <th />
                      <th scope="col">{t("chBefore")}</th>
                      <th scope="col">{t("chControl")}</th>
                      <th scope="col">{t("chDelayed")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {checks.map(([id, c]) => (
                      <tr key={id}>
                        <th scope="row">{name(id)}</th>
                        <td>{score(c.before)}</td>
                        <td>{score(c.control)}</td>
                        <td>{score(c.delayed)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="small muted">{t("threeNote")}</p>
              </>
            )}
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
                onClick={async () => {
                  if (!confirm(t("resetData") + "?")) return;
                  try {
                    // the copy on the server goes too; otherwise nobody could delete it later
                    await leaveClass();
                    resetAll();
                  } catch (e) {
                    alert(t(errKey(e instanceof ApiError ? e.message : "other")));
                  }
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
