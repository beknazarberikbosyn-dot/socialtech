import { useMemo, useState } from "react";
import { TOPICS, topicById, tr } from "../data/graph";
import { CLASS_WELLBEING, MOCK_CLASS, rootGapsOf } from "../data/mockClass";
import { useT } from "../i18n";
import { levelOf, masteryPct } from "../lib/mastery";
import { setState, uid, useStore } from "../lib/store";
import { useTopicName } from "../components/Fx";

const isGap = (v: number | undefined) => levelOf(v) === "gap";

/** Pen line, no area fill, hatched window before the mock test (last 5 days). */
function Sparkline({ data }: { data: { day: string; avg: number }[] }) {
  const { t, f, lang } = useT();
  const sw = 320;
  const sh = 110;
  const y = (v: number) => sh - 18 - ((v - 1) / 4) * (sh - 34);
  const pts = data.map((d, i) => [(i / (data.length - 1)) * (sw - 24) + 12, y(d.avg)] as const);
  const path = pts.map(([x, yy], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${yy.toFixed(1)}`).join(" ");
  const last = data[data.length - 1];
  const w0 = pts[Math.max(0, pts.length - 5)][0];
  const w1 = pts[pts.length - 1][0];
  const num = (v: number) => v.toFixed(1).replace(".", lang === "en" ? "." : ",");
  return (
    <svg viewBox={`0 0 ${sw} ${sh}`} className="spark" role="img" aria-label={`${t("wbTrend")}: ${num(data[0].avg)} → ${num(last.avg)}`}>
      <g fontFamily="M PLUS 1p, sans-serif" fontSize="15" fill="var(--ink-2)">
        <text x="12" y={sh - 2}>{t("spAgo")}</text>
        <text x={sw - 12} y={sh - 2} textAnchor="end">{f("spNow", { v: num(last.avg) })}</text>
        <text x="0" y={y(5) + 4}>5</text>
        <text x="0" y={y(1) + 4}>1</text>
      </g>
      <path d={`M12 ${y(3)} H${sw - 12}`} stroke="var(--ink-2)" strokeDasharray="1 4" strokeLinecap="round" />
      <rect x={w0} y={y(5)} width={w1 - w0} height={y(1) - y(5)} fill="url(#hatch-big)" opacity=".35" />
      <text x={w0 - 6} y={y(5) + 12} textAnchor="end" fontFamily="M PLUS 1p, sans-serif" fontSize="15" fontWeight="700" fill="var(--ink)">
        {t("spMock")}
      </text>
      <path d={path} fill="none" stroke="var(--blue)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="4.5" fill="var(--card)" stroke="var(--blue)" strokeWidth="2.5" />
    </svg>
  );
}

const HATCH = "repeating-linear-gradient(45deg,var(--verm) 0 2.2px,transparent 2.2px 5px),var(--card)";

export function Teacher() {
  const { t, f, lang } = useT();
  const name = useTopicName();
  const myTheta = useStore((s) => s.theta);
  const custom = useStore((s) => s.customTasks);
  const hasMe = Object.keys(myTheta).length > 0;

  const rows = useMemo(
    () => [...(hasMe ? [{ id: "me", name: t("you"), theta: myTheta }] : []), ...MOCK_CLASS],
    [hasMe, myTheta, t]
  );

  const rootsOf = useMemo(() => new Map(rows.map((r) => [r.id, new Set(rootGapsOf(r.theta, isGap))])), [rows]);

  const freq = useMemo(() => {
    const fr: Record<string, number> = {};
    for (const r of rows) for (const g of rootsOf.get(r.id)!) fr[g] = (fr[g] ?? 0) + 1;
    return Object.entries(fr).sort((a, b) => b[1] - a[1]);
  }, [rows, rootsOf]);

  const gapT = TOPICS.map((tp) => rows.filter((r) => isGap(r.theta[tp.id])).length);
  const rootT = TOPICS.map((tp) => rows.filter((r) => rootsOf.get(r.id)!.has(tp.id)).length);
  const mxR = Math.max(...rootT);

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
  const word = (k: "lvl_root" | "lvl_gap" | "lvl_shaky" | "lvl_solid" | "lvl_unknown") => t(k);

  return (
    <section className="sheet" aria-labelledby="h7t">
      <div className="wrap">
        <div className="sheet-head">
          <span className="sheet-no">{f("sheet", { n: 7 })}</span>
          <h1 id="h7t">{t("teacherTitle")}</h1>
          <span className="cap">{t("teacherText")}</span>
        </div>
        <div className="spread wide">
          <div className="page-l">
            <p className="cap">{t("heatmap")}</p>
            <div className="heat-scroll">
              <table className="heat" style={{ marginTop: 6 }}>
                <thead>
                  <tr>
                    <th className="n" />
                    {TOPICS.map((tp) => (
                      <th key={tp.id} title={tr(tp.title, lang)} scope="col">
                        <span className="part">{tp.letter}</span>
                        <span className="sr">{tr(tp.title, lang)}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const roots = rootsOf.get(r.id)!;
                    return (
                      <tr key={r.id} className={r.id === "me" ? "me" : ""}>
                        <th scope="row">{r.name}</th>
                        {TOPICS.map((tp) => {
                          const v = r.theta[tp.id];
                          const lvl = levelOf(v);
                          const root = roots.has(tp.id);
                          const w = root ? word("lvl_root") : word(`lvl_${lvl}`);
                          return (
                            <td key={tp.id} className={`h-${lvl}${root ? " h-root" : ""}`} title={`${r.name}: ${tr(tp.title, lang)} — ${w}${v === undefined ? "" : ` · ${masteryPct(v)}%`}`}>
                              <span className="sr">{w}</span>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="tot">
                    <th scope="row">{t("totGap")}</th>
                    {gapT.map((n, i) => (
                      <td key={i}>{n}</td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">{t("totRoot")}</th>
                    {rootT.map((n, i) => (
                      <td key={i} className={n === mxR && n > 0 ? "max" : ""}>
                        {n}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>
            <div className="heat-key cap">
              {TOPICS.map((tp) => (
                <span key={tp.id}>
                  <span className="part" style={{ width: 20, height: 20, fontSize: 11 }}>{tp.letter}</span>
                  {name(tp.id)}
                </span>
              ))}
              <span style={{ flexBasis: "100%", height: 0 }} />
              <span><i className="sw" style={{ background: HATCH, border: "3px solid var(--ink)" }} />{word("lvl_root")}</span>
              <span><i className="sw" style={{ background: HATCH, border: "2px solid var(--ink)" }} />{word("lvl_gap")}</span>
              <span><i className="sw" style={{ background: "radial-gradient(circle,var(--ink-2) 0 .9px,transparent 1.3px) 0 0/5px 5px,var(--yellow-tint)", borderWidth: 1 }} />{word("lvl_shaky")}</span>
              <span><i className="sw" style={{ background: "var(--blue-tint)", border: "1px solid var(--blue)" }} />{word("lvl_solid")}</span>
              <span><i className="sw" style={{ borderStyle: "dashed" }} />{word("lvl_unknown")}</span>
            </div>
          </div>
          <div className="page-r act">
            <ol className="rail">
              {tip && (
                <li className="step">
                  <span className="num">1</span>
                  <div className="panel rootp">
                    <p className="cap">{t("weekTip")}</p>
                    <p className="tip-text">{tip}</p>
                    <p className="small">{t("tipHow")}</p>
                  </div>
                </li>
              )}
              <li className="step">
                <span className="num">{tip ? 2 : 1}</span>
                <div className="panel flat">
                  <p className="cap">{t("rootFreq")}</p>
                  <ul className="freq" style={{ marginTop: 6 }}>
                    {freq.slice(0, 6).map(([id, n]) => (
                      <li key={id}>
                        <span style={{ display: "flex", gap: 6, alignItems: "center", minWidth: 0 }}>
                          <span className="part" style={{ width: 20, height: 20, fontSize: 11 }}>{topicById(id).letter}</span>
                          <span>{name(id)}</span>
                        </span>
                        <div className="bar">
                          <i className="fill-gap" style={{ width: `${(n / rows.length) * 100}%` }} />
                        </div>
                        <b>{n}</b>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
              <li className="step">
                <span className="num">{tip ? 3 : 2}</span>
                <div className="panel flat">
                  <p className="cap">{t("wbTrend")}</p>
                  <Sparkline data={CLASS_WELLBEING} />
                  <p className="small muted">{t("wbTrendNote")}</p>
                </div>
              </li>
              <li className="step">
                <span className="num">{tip ? 4 : 3}</span>
                <div className="panel flat">
                  <p className="step-title">{t("addTask")}</p>
                  <form
                    className="form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const answer = Number(form.answer.replace(",", "."));
                      if (!form.text.trim() || !Number.isFinite(answer)) return;
                      setState((s) => ({ customTasks: [...s.customTasks, { id: `c-${uid()}`, topicId: form.topicId, text: form.text.trim(), answer, hint: form.hint.trim() }] }));
                      setForm((x) => ({ ...x, text: "", answer: "", hint: "" }));
                      setSaved(true);
                      setTimeout(() => setSaved(false), 3000);
                    }}
                  >
                    <div className="form-row">
                      <label>
                        {t("topic")}
                        <select value={form.topicId} onChange={(e) => setForm({ ...form, topicId: e.target.value })}>
                          {TOPICS.map((tp) => (
                            <option key={tp.id} value={tp.id}>
                              {tp.letter} · {tr(tp.title, lang)}
                            </option>
                          ))}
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
                    <div className="btns">
                      <button className="btn btn-primary">{t("save")}</button>
                      {saved && <span className="ok-text" role="status">{t("saved")}</span>}
                      {custom.length > 0 && <span className="muted small">+{custom.length}</span>}
                    </div>
                  </form>
                </div>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
