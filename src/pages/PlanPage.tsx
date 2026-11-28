import { Link } from "react-router-dom";
import { topicById, tr } from "../data/graph";
import { useT } from "../i18n";
import { buildPlan, daysUntil } from "../lib/plan";
import { todayISO, useStore } from "../lib/store";
import { WellbeingCheck } from "../components/WellbeingCheck";
import { CountUp } from "../components/Fx";

export function PlanPage() {
  const { t, lang } = useT();
  const state = useStore((s) => s);
  const left = daysUntil(state.profile?.examDate);

  if (!state.diagnostic) {
    return (
      <div className="narrow stack">
        <h1>{t("planTitle")}</h1>
        <p className="card">{t("needDiag")}</p>
        <Link to={state.profile ? "/diagnostic" : "/start"} className="btn btn-primary">{t("ctaDiag")}</Link>
      </div>
    );
  }

  const plan = buildPlan(state);
  const fmt = (d: string) =>
    new Date(d).toLocaleDateString(lang === "kk" ? "kk-KZ" : lang === "en" ? "en-GB" : "ru-RU", { weekday: "short", day: "numeric", month: "short" });

  return (
    <div className="stack">
      <div className="plan-head">
        <div>
          <h1>{t("planTitle")}</h1>
          <p className="lead">{t("planText")}</p>
        </div>
        {left !== null && (
          <div className="countdown tilt">
            <b><CountUp value={left} /></b>
            <span>{t("daysLeft")}</span>
          </div>
        )}
      </div>
      <WellbeingCheck />
      <div className="plan-grid">
        {plan.map((day, idx) => {
          const isToday = day.date === todayISO();
          return (
            <article key={day.date} data-reveal style={{ ["--i" as string]: idx % 5 }} className={`card day ${isToday ? "day-today" : ""} ${day.light ? "day-light" : ""}`}>
              <header>
                <span>{isToday ? t("today") : fmt(day.date)}</span>
                {day.light && <span className="tag tag-soft">{t("lightDay")}</span>}
              </header>
              {day.items.length === 0 ? (
                <p className="muted small">{t("rest")}</p>
              ) : (
                <ul>
                  {day.items.map((it, i) => (
                    <li key={i}>
                      <span className={`tag ${it.type === "learn" ? "tag-learn" : "tag-review"}`}>{t(it.type)}</span>
                      {isToday ? (
                        <Link to={`/practice/${it.topicId}`}>{tr(topicById(it.topicId).title, lang)}</Link>
                      ) : (
                        <span>{tr(topicById(it.topicId).title, lang)}</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
