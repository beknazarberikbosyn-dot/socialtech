import { Link } from "react-router-dom";
import { topicById } from "../data/graph";
import { useT } from "../i18n";
import { buildPlan, daysUntil } from "../lib/plan";
import { todayISO, useStore } from "../lib/store";
import { WellbeingCheck } from "../components/WellbeingCheck";
import { Pict, useTopicName } from "../components/Fx";

export function PlanPage() {
  const { t, f, lang } = useT();
  const name = useTopicName();
  const state = useStore((s) => s);
  const left = daysUntil(state.profile?.examDate);
  const locale = lang === "kk" ? "kk-KZ" : lang === "en" ? "en-GB" : "ru-RU";

  if (!state.diagnostic) {
    return (
      <section className="sheet" aria-labelledby="h5p">
        <div className="wrap">
          <div className="sheet-head">
            <span className="sheet-no">{f("sheet", { n: 5 })}</span>
            <h1 id="h5p">{t("planTitle")}</h1>
          </div>
          <ol className="rail">
            <li className="step">
              <span className="num now">1</span>
              <div className="panel active">
                <p>{t("needDiag")}</p>
                <div className="btns">
                  <Link to={state.profile ? "/diagnostic" : "/start"} className="btn btn-primary">{t("ctaDiag")}</Link>
                </div>
              </div>
            </li>
          </ol>
        </div>
      </section>
    );
  }

  const plan = buildPlan(state);
  const today = plan.find((d) => d.date === todayISO()) ?? plan[0];
  const todayLearn = today.items.find((i) => i.type === "learn") ?? today.items[0];
  const week = plan.slice(0, 7);
  const rest = plan.slice(7);
  const wbToday = state.wellbeing.find((w) => w.date === todayISO());
  const kit: Record<string, number> = {};
  let restDays = 0;
  week.forEach((d) => {
    if (!d.items.length) restDays++;
    d.items.forEach((it) => it.type === "learn" && (kit[it.topicId] = (kit[it.topicId] ?? 0) + 1));
  });
  const day = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d).toLocaleDateString(locale, o);
  const exam = state.profile?.examDate ? day(state.profile.examDate, { day: "numeric", month: "long" }) : "";

  const rows = (days: typeof plan) =>
    days.map((d) => (
      <li key={d.date}>
        <span className="d">
          {d.date === todayISO() ? t("today") : day(d.date, { weekday: "short", day: "numeric" })}
          <small>{day(d.date, { month: "short" })}</small>
        </span>
        <span className="items">
          {d.light && (
            <span className="it">
              <span className="tag light">{t("lightDay")}</span>
              {wbToday && <span className="small muted">{f("energy", { n: wbToday.value })}</span>}
            </span>
          )}
          {d.items.length === 0 ? (
            <span className="it">
              <Pict name="rest" />
              <span>{t("rest")}</span>
            </span>
          ) : (
            d.items.map((it, i) => (
              <span className="it" key={i}>
                <Pict name={it.type === "learn" ? "pencil" : "review"} />
                <span className={`tag ${it.type === "learn" ? "new" : ""}`}>{t(it.type)}</span>
                {d.date === todayISO() ? <Link to={`/practice/${it.topicId}`}>{name(it.topicId)}</Link> : <span>{name(it.topicId)}</span>}
              </span>
            ))
          )}
        </span>
      </li>
    ));

  return (
    <section className="sheet" aria-labelledby="h5p">
      <div className="wrap">
        <div className="sheet-head">
          <span className="sheet-no">{f("sheet", { n: 5 })}</span>
          <h1 id="h5p">{t("planTitle")}</h1>
        </div>
        <div className="spread">
          <div className="page-l act">
            <ol className="rail">
              <li className="step">
                <span className="num now">1</span>
                <div className="panel active">
                  <p className="cap">{f("todayDate", { d: day(today.date, { weekday: "short", day: "numeric", month: "short" }) })}</p>
                  {todayLearn ? (
                    <p className="step-title">
                      {t(todayLearn.type)}: <span className="part" style={{ verticalAlign: 3 }}>{topicById(todayLearn.topicId).letter}</span> {name(todayLearn.topicId)}
                    </p>
                  ) : (
                    <p className="step-title">{t("rest")}</p>
                  )}
                  <p className="small">{t("planText")}</p>
                  <div className="btns">
                    {todayLearn && <Link to={`/practice/${todayLearn.topicId}`} className="btn btn-primary">{t("start")}</Link>}
                    <a className="btn" href="#wb">
                      <Pict name="rest" />
                      <span>{t("tired")}</span>
                    </a>
                  </div>
                </div>
              </li>
            </ol>
            {left !== null && (
              <div className="count">
                <b>{left}</b>
                <span className="cap" style={{ paddingBottom: 4 }}>{f("daysLeft2", { d: exam })}</span>
              </div>
            )}
            <div className="panel flat mt">
              <WellbeingCheck id="wb" />
            </div>
          </div>
          <div className="page-r">
            <div className="kitlist">
              <p className="cap">{t("kit")}</p>
              <ul>
                {Object.entries(kit).map(([id, n]) => (
                  <li key={id}>
                    <span className="part">{topicById(id).letter}</span>
                    {name(id)} <span className="x">×{n}</span>
                  </li>
                ))}
                {restDays > 0 && (
                  <li>
                    <Pict name="rest" style={{ width: 22, height: 22 }} />
                    {t("restShort")} <span className="x">×{restDays}</span>
                  </li>
                )}
              </ul>
            </div>
            <ol className="week">{rows(week)}</ol>
            {rest.length > 0 && <ol className="week">{rows(rest)}</ol>}
          </div>
        </div>
      </div>
    </section>
  );
}
