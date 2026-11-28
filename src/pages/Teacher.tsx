import { useMemo, useState } from "react";
import { TOPICS, topicById, tr } from "../data/graph";
import { CLASS_WELLBEING, MOCK_CLASS, rootGapsOf } from "../data/mockClass";
import { useT } from "../i18n";
import { levelOf, masteryPct } from "../lib/mastery";
import { setState, uid, useStore } from "../lib/store";

const isGap = (v: number | undefined) => levelOf(v) === "gap";

function Sparkline({ data }: { data: { day: string; avg: number }[] }) {
  const w = 320;
  const h = 90;
  const min = 1;
  const max = 5;
  const pts = data.map((d, i) => [(i / (data.length - 1)) * (w - 20) + 10, h - 10 - ((d.avg - min) / (max - min)) * (h - 20)] as const);
  const path = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const last = data[data.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="spark" role="img" aria-label={`avg ${last.avg}`}>
      <line x1="10" x2={w - 10} y1={h - 10 - ((3 - min) / (max - min)) * (h - 20)} y2={h - 10 - ((3 - min) / (max - min)) * (h - 20)} className="spark-mid" />
      <path d={`${path} L${pts[pts.length - 1][0]},${h - 10} L${pts[0][0]},${h - 10} Z`} className="spark-area" />
      <path d={path} className="spark-line" pathLength={1} />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="4" className="spark-dot" />
      <text x={10} y={12} className="spark-label">{data[0].day}</text>
      <text x={w - 10} y={12} textAnchor="end" className="spark-label">{last.day} · {last.avg.toFixed(1)}</text>
    </svg>
  );
}

export function Teacher() {
  const { t, lang } = useT();
  const myTheta = useStore((s) => s.theta);
  const custom = useStore((s) => s.customTasks);
  const hasMe = Object.keys(myTheta).length > 0;

  const rows = useMemo(
    () => [...(hasMe ? [{ id: "me", name: t("you"), theta: myTheta }] : []), ...MOCK_CLASS],
    [hasMe, myTheta, t]
  );

  const freq = useMemo(() => {
    const f: Record<string, number> = {};
    for (const r of rows) for (const g of rootGapsOf(r.theta, isGap)) f[g] = (f[g] ?? 0) + 1;
    return Object.entries(f).sort((a, b) => b[1] - a[1]);
  }, [rows]);

  const [form, setForm] = useState({ topicId: "fractions", text: "", answer: "", hint: "" });
  const [saved, setSaved] = useState(false);

  const top = freq[0];
  const tip =
    top &&
    {
      ru: `У ${top[1]} из ${rows.length} учеников корневой пробел в теме «${tr(topicById(top[0]).title, "ru")}». Один урок повторения закроет ${top[1] * 2 >= rows.length ? "полкласса" : "большую группу"} и разблокирует темы выше по мосту.`,
      kk: `${rows.length} оқушының ${top[1]}-інде «${tr(topicById(top[0]).title, "kk")}» тақырыбында түбірлік олқылық бар. Бір қайталау сабағы сыныптың жартысын жабады.`,
      en: `${top[1]} of ${rows.length} students have a root gap in “${tr(topicById(top[0]).title, "en")}”. One review lesson closes half the class and unlocks the topics above it.`,
    }[lang];

  return (
    <div className="stack">
      <h1>{t("teacherTitle")}</h1>
      <p className="lead">{t("teacherText")}</p>

      {tip && (
        <section className="card tip glow" data-reveal>
          <span className="tag tag-accent">{t("weekTip")}</span>
          <p>{tip}</p>
        </section>
      )}

      <section className="card card-flush">
        <h3 className="pad">{t("heatmap")}</h3>
        <div className="heat-scroll">
          <table className="heat">
            <thead>
              <tr>
                <th />
                {TOPICS.map((tp) => (
                  <th key={tp.id} title={tr(tp.title, lang)}>
                    <span>{tr(tp.title, lang)}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => {
                const roots = new Set(rootGapsOf(r.theta, isGap));
                return (
                  <tr key={r.id} className={r.id === "me" ? "me" : ""} style={{ ["--r" as string]: ri }}>
                    <th>{r.name}</th>
                    {TOPICS.map((tp, ci) => {
                      const v = r.theta[tp.id];
                      const lvl = levelOf(v);
                      return (
                        <td key={tp.id} style={{ ["--c" as string]: ci }} className={`h-${lvl} ${roots.has(tp.id) ? "h-root" : ""}`} title={v === undefined ? "" : `${masteryPct(v)}%`}>
                          {roots.has(tp.id) ? "●" : ""}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid2">
        <section className="card">
          <h3>{t("rootFreq")}</h3>
          <ul className="freq">
            {freq.slice(0, 6).map(([id, n], i) => (
              <li key={id} data-reveal style={{ ["--i" as string]: i }}>
                <span>{tr(topicById(id).title, lang)}</span>
                <div className="bar bar-gap"><i style={{ width: `${(n / rows.length) * 100}%` }} /></div>
                <b>{n}</b>
              </li>
            ))}
          </ul>
        </section>
        <section className="card">
          <h3>{t("wbTrend")}</h3>
          <Sparkline data={CLASS_WELLBEING} />
          <p className="muted small">{t("wbTrendNote")}</p>
        </section>
      </div>

      <section className="card">
        <h3>{t("addTask")}</h3>
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            const answer = Number(form.answer.replace(",", "."));
            if (!form.text.trim() || !Number.isFinite(answer)) return;
            setState((s) => ({ customTasks: [...s.customTasks, { id: `c-${uid()}`, topicId: form.topicId, text: form.text.trim(), answer, hint: form.hint.trim() }] }));
            setForm((f) => ({ ...f, text: "", answer: "", hint: "" }));
            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
          }}
        >
          <div className="form-row">
            <label>
              {t("topic")}
              <select value={form.topicId} onChange={(e) => setForm({ ...form, topicId: e.target.value })}>
                {TOPICS.map((tp) => <option key={tp.id} value={tp.id}>{tr(tp.title, lang)}</option>)}
              </select>
            </label>
            <label>
              {t("answer")}
              <input inputMode="decimal" value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} required />
            </label>
          </div>
          <label>
            {t("taskText")}
            <textarea rows={3} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} required />
          </label>
          <label>
            {t("hint")}
            <input value={form.hint} onChange={(e) => setForm({ ...form, hint: e.target.value })} />
          </label>
          <div className="row">
            <button className="btn btn-primary">{t("save")}</button>
            {saved && <span className="ok-text">{t("saved")}</span>}
            {custom.length > 0 && <span className="muted small">+{custom.length}</span>}
          </div>
        </form>
      </section>
    </div>
  );
}
