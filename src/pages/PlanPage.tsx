import { useMemo } from "react";
import { Link } from "react-router-dom";
import { genTask } from "../data/gen";
import { topicById, tr } from "../data/graph";
import { localeOf, useT } from "../i18n";
import { buildPlan, type PlanDay, type PlanItem } from "../lib/plan";
import { todayISO, useStore } from "../lib/store";
import { Homework } from "../components/ClassPanel";
import { WellbeingCheck } from "../components/WellbeingCheck";
import { Pict, useTopicName } from "../components/Fx";

export const itemLink = (it: PlanItem) => (it.type === "control" || it.type === "delayed" ? `/check/${it.topicId}` : `/practice/${it.topicId}`);

/** Two lessons on one topic in a day are one line. */
const merge = (items: PlanItem[]) =>
  items.reduce<PlanItem[]>((out, it) => {
    const same = out.find((x) => x.topicId === it.topicId && x.type === it.type && x.done === it.done);
    if (same) same.minutes += it.minutes;
    else out.push({ ...it });
    return out;
  }, []);

export function PlanPage() {
  const { t, f, lang } = useT();
  const name = useTopicName();
  const state = useStore((s) => s);
  const plan = useMemo(() => (state.diagnostic ? buildPlan(state) : null), [state]);

  if (!plan) {
    return (
      <section className="sheet" aria-labelledby="h5p">
        <div className="wrap">
          <div className="sheet-head">
            <span className="sheet-no">{f("sheet", { n: 5 })}</span>
            <h1 id="h5p">{t("planTitle")}</h1>
          </div>
          <Homework />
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

  if (!plan.days.length) {
    const examToday = state.profile?.examDate === todayISO();
    return <section className="sheet"><div className="wrap">
      <h1>{examToday ? { ru: "Сегодня экзамен", kk: "Бүгін емтихан", en: "Exam day" }[lang]
        : { ru: "Дата экзамена прошла", kk: "Емтихан күні өтті", en: "Exam date passed" }[lang]}</h1>
      <Link className="btn btn-primary" to="/me">{{ ru: "Мои результаты", kk: "Нәтижелерім", en: "My results" }[lang]}</Link>
      <Homework />
    </div></section>;
  }
  const today = plan.days[0];
  const open = today.items.filter((i) => !i.done);
  const first = open.find((i) => i.type !== "review") ?? open[0];
  const near = plan.days.slice(0, 7);
  const weeks: PlanDay[][] = [];
  for (let i = 7; i < plan.days.length; i += 7) weeks.push(plan.days.slice(i, i + 7));
  const wbToday = state.wellbeing.find((w) => w.date === todayISO());
  const day = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d.slice(0, 10)}T12:00`).toLocaleDateString(localeOf(lang), o);
  const short = (d: string) => day(d, { day: "numeric", month: "short" });
  const hours = (min: number) => f("hours", { n: (min / 60).toFixed(min < 600 ? 1 : 0).replace(".", lang === "en" ? "." : ",") });
  const icon = (it: PlanItem) => (it.type === "learn" ? "pencil" : it.type === "review" ? "review" : "sheet");
  function downloadWeek() {
    const key: string[] = [];
    let index = 0;
    const pages = near.map(d => {
      const items = d.items.filter(item => !item.done).map(item => {
        index++;
        const seed = (Number(d.date.replace(/-/g,""))*31 + index) % 1000000;
        const task = genTask(item.topicId, 0, seed);
        const options = task.choices?.map((s,j)=>(j+1)+") "+s).join("   ") ?? "";
        key.push(index+". "+tr(task.explanation,lang));
        return [index+". "+name(item.topicId)+" · "+item.minutes+" min",tr(task.text,lang),options,
          "→ "+tr(task.hints[0],lang)].filter(Boolean).join("\n");
      });
      return [d.date,...items].join("\n\n");
    });
    const answerTitle = {ru:"Разбор",kk:"Талдау",en:"Solutions"}[lang];
    const file = new Blob(["Kópir · "+today.date+"\n\n",pages.join("\n\n"),"\n\n"+answerTitle+"\n",key.join("\n")],{type:"text/plain;charset=utf-8"});
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "Kopir-"+today.date+".txt";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  const kit: Record<string, number> = {};
  near.forEach((d) => d.items.forEach((it) => it.type === "learn" && !it.done && (kit[it.topicId] = (kit[it.topicId] ?? 0) + 1)));

  return (
    <section className="sheet" aria-labelledby="h5p">
      <div className="wrap">
        <div className="sheet-head">
          <span className="sheet-no">{f("sheet", { n: 5 })}</span>
          <h1 id="h5p">{t("planTitle")}</h1>
        </div>
        <div className="spread">
          <div className="page-l act">
            <Homework />
            <ol className="rail">
              <li className="step">
                <span className="num now">1</span>
                <div className="panel active">
                  <p className="cap">{f("todayDate", { d: day(today.date, { weekday: "short", day: "numeric", month: "short" }) })}</p>
                  {first ? (
                    <p className="step-title">
                      {t(first.type)}: <span className="part" style={{ verticalAlign: 3 }}>{topicById(first.topicId).letter}</span> {name(first.topicId)} · {f("minutes", { n: first.minutes })}
                    </p>
                  ) : (
                    <p className="step-title">{today.items.length ? t("todayAll") : t("rest")}</p>
                  )}
                  <p className="small">{t("planText")}</p>
                  <div className="btns">
                    {first && <Link to={itemLink(first)} className="btn btn-primary">{t("start")}</Link>}
                    <a className="btn" href="#wb">
                      <Pict name="rest" />
                      <span>{t("tired")}</span>
                    </a>
                  </div>
                </div>
              </li>
            </ol>
            {plan.daysLeft !== null && state.profile && (
              <div className="count">
                <b>{plan.daysLeft}</b>
                <span className="cap" style={{ paddingBottom: 4 }}>{f("daysLeft2", { d: day(state.profile.examDate, { day: "numeric", month: "long" }) })}</span>
              </div>
            )}
            <div className="panel flat mt">
              <p className="cap">{t("strat")}</p>
              <p>{t(plan.strategy === "full" ? "stratFull" : "stratPrio")}</p>
              <dl className="facts">
                <dt>{t("needMin")}</dt>
                <dd>{hours(plan.minutesNeeded)}</dd>
                <dt>{t("haveMin")}</dt>
                <dd>{hours(plan.minutesAvailable)}</dd>
              </dl>
              {plan.daysLeft === null && <p className="small">{t("noDate")}</p>}
              {plan.finalFrom && <p className="small">{f("finalFrom", { d: day(plan.finalFrom, { day: "numeric", month: "long" }) })}</p>}
              {plan.dropped.length > 0 && (
                <>
                  <p className="small">
                    <b>{t("dropped")}:</b> {plan.dropped.map(name).join(", ")}
                  </p>
                  <p className="small muted">{t("droppedTip")}</p>
                </>
              )}
              {state.profile?.goal === "ent" && <p className="small muted">{t("weightNote")}</p>}
              <div className="btns">
                <Link to="/start" className="btn btn-sm">{t("editProfile")}</Link>
              </div>
            </div>
            <div className="panel flat mt">
              <WellbeingCheck id="wb" />
            </div>
          </div>
          <div className="page-r">
            <div className="kitlist">
              <p className="cap">{t("kit")}</p>
              {near.some(d=>d.items.some(i=>!i.done)) && <button className="btn" type="button" onClick={downloadWeek}>
                {{ru:"Дополнительная практика на неделю · TXT",kk:"Апталық қосымша жаттығу · TXT",en:"Extra weekly practice · TXT"}[lang]}
              </button>}
              <ul>
                {Object.entries(kit).map(([id, n]) => (
                  <li key={id}>
                    <span className="part">{topicById(id).letter}</span>
                    {name(id)} <span className="x">×{n}</span>
                  </li>
                ))}
              </ul>
            </div>
            <ol className="week">
              {near.map((d) => (
                <li key={d.date}>
                  <span className="d">
                    {d.date === today.date ? t("today") : day(d.date, { weekday: "short", day: "numeric" })}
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
                      merge(d.items).map((it, i) => (
                        <span className="it" key={i}>
                          <Pict name={icon(it)} />
                          <span className={`tag ${it.type === "learn" ? "new" : ""}`}>{t(it.type)}</span>
                          {d.date === today.date && !it.done ? <Link className="what" to={itemLink(it)}>{name(it.topicId)}</Link> : <span className="what">{name(it.topicId)}</span>}
                          <span className="small muted when">
                            {it.done ? `✓ ${t("doneTag")}` : f("minutes", { n: it.minutes })}
                            {it.carried && <small>{t("carried")}</small>}
                          </span>
                        </span>
                      ))
                    )}
                  </span>
                </li>
              ))}
            </ol>
            {weeks.length > 0 && (
              <details className="later">
                <summary>{t("laterWeeks")}</summary>
                <ol>
                  {weeks.map((w) => {
                    const items = w.flatMap((d) => d.items);
                    const fresh = [...new Set(items.filter((i) => i.type === "learn").map((i) => i.topicId))];
                    return (
                      <li key={w[0].date}>
                        <b>{short(w[0].date)} – {short(w[w.length - 1].date)}</b>
                        {fresh.length > 0 && <span>{t("newTopics")}: {fresh.map(name).join(", ")}</span>}
                        <span className="muted">{f("reviewsN", { n: items.filter((i) => i.type !== "learn").length })}</span>
                      </li>
                    );
                  })}
                </ol>
              </details>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
