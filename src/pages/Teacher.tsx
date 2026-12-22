import { useCallback, useEffect, useMemo, useState } from "react";
import { demoPanel } from "../data/mockClass";
import { TOPICS, topicById, tr } from "../data/graph";
import { errKey, localeOf, useT } from "../i18n";
import { groupsOf, type ClassPanel, type Group, type Score } from "../lib/classroom";
import { rootsOf } from "../lib/evidence";
import { setState, todayISO, uid, useStore } from "../lib/store";
import { ApiError, createClass, loadPanel, openClass, teacherAction } from "../lib/sync";
import { parseNumber } from "../lib/tasks";
import { useTopicName } from "../components/Fx";

const codeOf = (e: unknown) => (e instanceof ApiError ? e.message : "other");
const REFRESH = 10_000;

/** Pen line, no area fill. The hatched window (demo only) marks the days before the mock test. */
function Sparkline({ data, mock }: { data: { day: string; avg: number }[]; mock: boolean }) {
  const { t, f, lang } = useT();
  const sw = 320;
  const sh = 110;
  const y = (v: number) => sh - 18 - ((v - 1) / 4) * (sh - 34);
  const pts = data.map((d, i) => [(i / Math.max(1, data.length - 1)) * (sw - 24) + 12, y(d.avg)] as const);
  const path = pts.map(([x, yy], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${yy.toFixed(1)}`).join(" ");
  const last = data[data.length - 1];
  const w0 = pts[Math.max(0, pts.length - 5)][0];
  const w1 = pts[pts.length - 1][0];
  const num = (v: number) => v.toFixed(1).replace(".", lang === "en" ? "." : ",");
  return (
    <svg viewBox={`0 0 ${sw} ${sh}`} className="spark" role="img" aria-label={`${t("wbTrend")}: ${num(data[0].avg)} → ${num(last.avg)}`}>
      <g fontFamily="M PLUS 1p, sans-serif" fontSize="15" fill="var(--ink-2)">
        <text x="12" y={sh - 2}>{data.length > 1 ? data[0].day.split("-").reverse().join(".") : ""}</text>
        <text x={sw - 12} y={sh - 2} textAnchor="end">{`${last.day.split("-").reverse().join(".")} · ${num(last.avg)}`}</text>
        <text x="0" y={y(5) + 4}>5</text>
        <text x="0" y={y(1) + 4}>1</text>
      </g>
      <path d={`M12 ${y(3)} H${sw - 12}`} stroke="var(--ink-2)" strokeDasharray="1 4" strokeLinecap="round" />
      {mock && (
        <>
          <rect x={w0} y={y(5)} width={w1 - w0} height={y(1) - y(5)} fill="url(#hatch-big)" opacity=".35" />
          <text x={w0 - 6} y={y(5) + 12} textAnchor="end" fontFamily="M PLUS 1p, sans-serif" fontSize="15" fontWeight="700" fill="var(--ink)">
            {t("spMock")}
          </text>
        </>
      )}
      <path d={path} fill="none" stroke="var(--blue)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="4.5" fill="var(--card)" stroke="var(--blue)" strokeWidth="2.5" />
      <title>{f("faceOf", { n: num(last.avg) })}</title>
    </svg>
  );
}

const HATCH = "repeating-linear-gradient(45deg,var(--verm) 0 2.2px,transparent 2.2px 5px),var(--card)";

export function Teacher() {
  const { t, f } = useT();
  const teacher = useStore((s) => s.teacher);
  const [real, setReal] = useState(!!teacher);
  return (
    <section className="sheet" aria-labelledby="h7t">
      <div className="wrap">
        <div className="sheet-head">
          <span className="sheet-no">{f("sheet", { n: 7 })}</span>
          <h1 id="h7t">{t("teacherTitle")}</h1>
          <span className="cap">{t("teacherText")}</span>
        </div>
        <div className="seg" role="group" style={{ marginBottom: 20 }}>
          <button type="button" aria-pressed={!real} onClick={() => setReal(false)}>{t("demoClass")}</button>
          <button type="button" aria-pressed={real} onClick={() => setReal(true)}>{t("realClass")}</button>
        </div>
        {!real ? <Demo /> : teacher ? <Real key={teacher.code} /> : <Entry />}
      </div>
    </section>
  );
}

function Demo() {
  const { t } = useT();
  const answers = useStore((s) => s.answers);
  const panel = useMemo(() => demoPanel({ name: t("you"), answers }), [answers, t("you")]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <p className="panel flat" style={{ marginBottom: 20 }}>{t("demoNote")}</p>
      <PanelView panel={panel} />
    </>
  );
}

/** No class on this device yet: create one, or open an existing one with the key. */
function Entry() {
  const { t } = useT();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [key, setKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const run = (job: () => Promise<void>) => async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await job();
    } catch (x) {
      setError(codeOf(x));
      setBusy(false);
    }
  };
  return (
    <div className="spread">
      <div className="page-l">
        <form className="panel form" onSubmit={run(() => createClass(name))}>
          <p className="step-title">{t("createClass")}</p>
          <label>
            {t("className")}
            <input required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <div className="btns">
            <button className="btn btn-primary" disabled={busy}>{t("createClass")}</button>
          </div>
        </form>
        {error && <p className="err" role="alert" style={{ marginTop: 12 }}>{t(errKey(error))}</p>}
      </div>
      <div className="page-r">
        <form className="panel flat form" onSubmit={run(() => openClass(code, key.trim()))}>
          <p className="step-title">{t("openClass")}</p>
          <label>
            {t("classCode")}
            <input required maxLength={7} value={code} autoComplete="off" onChange={(e) => setCode(e.target.value.toUpperCase())} />
          </label>
          <label>
            {t("teacherKey")}
            <input required type="password" value={key} autoComplete="off" onChange={(e) => setKey(e.target.value)} />
          </label>
          <div className="btns">
            <button className="btn" disabled={busy}>{t("open")}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Real() {
  const { t, f, lang } = useT();
  const teacher = useStore((s) => s.teacher)!;
  const [panel, setPanel] = useState<ClassPanel | null>(null);
  const [at, setAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [keyShown, setKeyShown] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setPanel(await loadPanel(teacher));
      setAt(new Date());
      setError(null);
    } catch (e) {
      setError(codeOf(e));
    }
  }, [teacher]);

  useEffect(() => {
    void refresh();
    const timer = setInterval(() => document.visibilityState === "visible" && void refresh(), REFRESH);
    return () => clearInterval(timer);
  }, [refresh]);

  const act = async (body: Record<string, unknown>) => {
    try {
      await teacherAction(teacher, body);
      await refresh();
      return true;
    } catch (e) {
      setError(codeOf(e));
      return false;
    }
  };
  const link = `${location.origin}${import.meta.env.BASE_URL}join/${teacher.code}`;

  return (
    <>
      <div className="panel flat invite">
        <div>
          <p className="cap">{t("classCode")} · {teacher.name}</p>
          <p className="code" data-testid="code">{teacher.code}</p>
        </div>
        <div>
          <p className="small">{t("inviteNote")}</p>
          <div className="btns">
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                navigator.clipboard?.writeText(link).then(
                  () => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  },
                  () => prompt(t("copyLink"), link)
                )
              }
            >
              {copied ? t("copied") : t("copyLink")}
            </button>
            {at && <span className="small muted">{f("updatedAt", { t: at.toLocaleTimeString(localeOf(lang), { hour: "2-digit", minute: "2-digit", second: "2-digit" }) })}</span>}
          </div>
        </div>
        <details>
          <summary>{t("teacherKey")}</summary>
          <p className="small">{t("keyNote")}</p>
          {keyShown ? <code className="key" data-testid="key">{teacher.key}</code> : <button type="button" className="btn btn-sm" onClick={() => setKeyShown(true)}>{t("showKey")}</button>}
          <div className="btns">
            <button type="button" className="btn btn-sm btn-quiet" onClick={() => confirm(t("signOutAsk")) && setState({ teacher: null })}>{t("signOut")}</button>
            <button
              type="button"
              className="btn btn-sm btn-quiet"
              onClick={async () => {
                if (!confirm(f("deleteAsk", { c: teacher.name }))) return;
                try {
                  await teacherAction(teacher, { action: "delete" });
                  setState({ teacher: null });
                } catch (e) {
                  setError(codeOf(e));
                }
              }}
            >
              {t("deleteClass")}
            </button>
          </div>
        </details>
      </div>
      {error && <p className="err" role="alert" style={{ marginBottom: 16 }}>{t(errKey(error))}</p>}
      {panel && (panel.students.length ? <PanelView panel={panel} act={act} /> : <p className="panel">{t("noStudents")}</p>)}
    </>
  );
}

type Act = (body: Record<string, unknown>) => Promise<boolean>;

/** Everything about one class. The demo class goes through exactly the same view. */
function PanelView({ panel, act }: { panel: ClassPanel; act?: Act }) {
  const { t, f, lang } = useT();
  const name = useTopicName();
  const rows = panel.students;
  const roots = useMemo(() => new Map(rows.map((r) => [r.id, new Set(rootsOf(r.levels).confirmed)])), [rows]);
  const groups = useMemo(() => groupsOf(rows), [rows]);
  const nameOf = (id: string) => rows.find((r) => r.id === id)?.name ?? "";
  const count = (fn: (r: (typeof rows)[number], id: string) => boolean) => TOPICS.map((tp) => rows.filter((r) => fn(r, tp.id)).length);
  const gapT = count((r, id) => r.levels[id] === "gap");
  const rootT = count((r, id) => roots.get(r.id)!.has(id));
  const maxRoot = Math.max(...rootT);
  const groupTitle = (g: Group) => (g.kind === "root" || g.kind === "possible" ? f(`g_${g.kind}`, { t: name(g.topicId!) }) : t(`g_${g.kind}`));
  const [target, setTarget] = useState<{ title: string; topicId: string; students: string[] } | null>(null);

  // three checks, class level: the same students before and after
  const checks = TOPICS.flatMap((tp) => {
    const who = rows.map((r) => r.checks[tp.id]).filter((c) => c?.control);
    if (!who.length) return [];
    const pct = (xs: (Score | undefined)[]) => {
      const ok = xs.filter((x): x is Score => !!x);
      return ok.length ? `${Math.round((ok.reduce((s, x) => s + x.right, 0) / ok.reduce((s, x) => s + x.total, 0)) * 100)}%` : "—";
    };
    const later = who.filter((c) => c!.delayed);
    return [{ id: tp.id, n: who.length, before: pct(who.map((c) => c!.before)), control: pct(who.map((c) => c!.control)), delayed: later.length ? `${pct(later.map((c) => c!.delayed))} (${later.length})` : "—" }];
  });
  const top = groups.find((g) => g.kind === "root" && g.students.length > 1);
  let no = 0;

  return (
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
              {rows.map((r) => (
                <tr key={r.id} className={r.id === "me" ? "me" : ""}>
                  <th scope="row">{r.name}</th>
                  {TOPICS.map((tp) => {
                    const lvl = r.levels[tp.id];
                    const root = roots.get(r.id)!.has(tp.id);
                    const w = t(root ? "lvl_root" : `lvl_${lvl}`);
                    return (
                      <td key={tp.id} className={`h-${lvl}${root ? " h-root" : ""}`} title={`${r.name}: ${tr(tp.title, lang)} — ${w}`}>
                        <span className="sr">{w}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="tot">
                <th scope="row">{t("rowGap")}</th>
                {gapT.map((n, i) => (
                  <td key={i}>{n}</td>
                ))}
              </tr>
              <tr>
                <th scope="row">{t("rowRoot")}</th>
                {rootT.map((n, i) => (
                  <td key={i} className={n === maxRoot && n > 0 ? "max" : ""}>{n}</td>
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
          <span><i className="sw" style={{ background: HATCH, border: "3px solid var(--ink)" }} />{t("lvl_root")}</span>
          <span><i className="sw" style={{ background: HATCH, border: "2px solid var(--ink)" }} />{t("lvl_gap")}</span>
          <span><i className="sw" style={{ background: "radial-gradient(circle,var(--ink-2) 0 .9px,transparent 1.3px) 0 0/5px 5px,var(--yellow-tint)", borderWidth: 1 }} />{t("lvl_shaky")}</span>
          <span><i className="sw" style={{ background: "var(--blue-tint)", border: "1px solid var(--blue)" }} />{t("lvl_solid")}</span>
          <span><i className="sw" style={{ borderStyle: "dashed" }} />{t("lvl_unknown")}</span>
        </div>

        <div className="panel flat mt">
          <p className="cap">{t("threeChecks")}</p>
          {checks.length === 0 ? (
            <p className="small muted">{t("checksEmpty")}</p>
          ) : (
            <>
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
                  {checks.map((c) => (
                    <tr key={c.id}>
                      <th scope="row">{name(c.id)} <span className="muted">{f("nStudents", { n: c.n })}</span></th>
                      <td>{c.before}</td>
                      <td>{c.control}</td>
                      <td>{c.delayed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="small muted">{t("checksClassNote")}</p>
            </>
          )}
        </div>
        {act && (
          <details className="later">
            <summary>{t("removeStudent")}</summary>
            <div className="chips" style={{ marginTop: 8 }}>
              {rows.map((r) => (
                <button key={r.id} type="button" className="btn btn-sm" onClick={() => confirm(f("removeAsk", { n: r.name })) && void act({ action: "remove", id: r.id })}>{r.name} ×</button>
              ))}
            </div>
          </details>
        )}
      </div>

      <div className="page-r act">
        <ol className="rail">
          {top && (
            <li className="step">
              <span className="num">{++no}</span>
              <div className="panel rootp">
                <p className="cap">{t("weekTip")}</p>
                <p className="tip-text">{f("tipReal", { n: top.students.length, m: rows.length, t: name(top.topicId!) })}</p>
              </div>
            </li>
          )}
          <li className="step">
            <span className="num">{++no}</span>
            <div className="panel flat">
              <p className="cap">{t("groups")}</p>
              <p className="small muted">{t("groupsNote")}</p>
              <ul className="groups">
                {groups.map((g) => (
                  <li key={g.kind + g.topicId}>
                    <p>
                      <b>{groupTitle(g)}</b> · {g.students.length}
                    </p>
                    <p className="small">{g.students.map(nameOf).join(", ")}</p>
                    {g.topicId && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => {
                          setTarget({ title: groupTitle(g), topicId: g.topicId!, students: g.students });
                          document.getElementById("assign")?.scrollIntoView({ behavior: "smooth" });
                        }}
                      >
                        {t("assignGroup")}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </li>
          <li className="step">
            <span className="num">{++no}</span>
            <div className="panel flat">
              <p className="cap">{t("weekReport")}</p>
              <dl className="facts">
                <dt>{t("wActive")}</dt>
                <dd>{panel.weekly.active} / {rows.length}</dd>
                <dt>{t("wAnswers")}</dt>
                <dd>{panel.weekly.answers}</dd>
                <dt>{t("wControls")}</dt>
                <dd>{panel.weekly.controls}</dd>
              </dl>
              {panel.weekly.topics.length === 0 ? (
                <p className="small muted">{t("wNone")}</p>
              ) : (
                <ul className="weekly">
                  {panel.weekly.topics.map((x) => (
                    <li key={x.topicId}>
                      <span>{topicById(x.topicId).letter} {name(x.topicId)}</span>
                      <span className="small">
                        {x.up > 0 && <span className="up">+{x.up} {t("wUp")}</span>}
                        {x.up > 0 && x.down > 0 && " · "}
                        {x.down > 0 && <span className="down">−{x.down} {t("wDown")}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
          <li className="step" id="assign">
            <span className="num">{++no}</span>
            <div className="panel flat">
              <p className="cap">{t("assignments")}</p>
              {panel.assignments.length === 0 && <p className="small muted">{t("noAssign")}</p>}
              <ul className="hw">
                {panel.assignments.map((a) => {
                  const total = a.custom ? 1 : a.count;
                  const who = Object.values(a.done);
                  return (
                    <li key={a.id}>
                      <span>
                        {name(a.topicId)} × {total}
                        <span className="small muted">
                          {" "}· {a.students ? f("nStudents", { n: who.length }) : t("whole")}
                          {a.due && ` · ${f("dueBy", { d: new Date(`${a.due}T12:00`).toLocaleDateString(localeOf(lang), { day: "numeric", month: "short" }) })}`}
                        </span>
                      </span>
                      <span className="small">
                        {f("doneOf", { n: who.filter((n) => n >= total).length, m: who.length })}
                        {act && (
                          <button type="button" className="btn btn-sm btn-quiet" onClick={() => void act({ action: "unassign", id: a.id })}>{t("remove")}</button>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <AssignForm key={target ? target.title + target.students.length : "all"} target={target} clear={() => setTarget(null)} act={act} suggested={top?.topicId ?? "fractions"} />
            </div>
          </li>
          {panel.wellbeing.length > 0 && (
            <li className="step">
              <span className="num">{++no}</span>
              <div className="panel flat">
                <p className="cap">{t("wbTrend")}</p>
                <Sparkline data={panel.wellbeing} mock={!act} />
                <p className="small muted">{t("wbTrendNote")}</p>
              </div>
            </li>
          )}
        </ol>
      </div>
    </div>
  );
}

function AssignForm({ target, clear, act, suggested }: { target: { title: string; topicId: string; students: string[] } | null; clear: () => void; act?: Act; suggested: string }) {
  const { t, lang } = useT();
  const [own, setOwn] = useState(false);
  const [form, setForm] = useState({ topicId: target?.topicId ?? suggested, count: 5, due: "", text: "", answer: "", hint: "" });
  const [note, setNote] = useState<"assigned" | "demoAssign" | "saved" | null>(null);
  const [busy, setBusy] = useState(false);
  const upd = (p: Partial<typeof form>) => setForm((x) => ({ ...x, ...p }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const answer = parseNumber(form.answer);
    if (own && (!form.text.trim() || !Number.isFinite(answer))) return;
    const custom = own ? { text: form.text.trim(), answer, hint: form.hint.trim() } : undefined;
    setNote(null);
    if (!act) {
      if (custom) setState((s) => ({ customTasks: [...s.customTasks, { ...custom, id: `c-${uid()}`, topicId: form.topicId }] }));
      setNote(custom ? "saved" : "demoAssign");
      return;
    }
    setBusy(true);
    const ok = await act({ action: "assign", topicId: form.topicId, count: form.count, due: form.due || null, students: target?.students ?? null, custom });
    setBusy(false);
    if (ok) {
      setNote("assigned");
      upd({ text: "", answer: "", hint: "" });
    }
  };

  return (
    <form className="form" style={{ marginTop: 16 }} onSubmit={submit}>
      <p className="step-title">{t("assignNew")}</p>
      <p className="small">
        {t("whom")}: <b>{target ? target.title : t("whole")}</b>{" "}
        {target && <button type="button" className="btn btn-sm btn-quiet" onClick={clear}>{t("whole")}</button>}
      </p>
      <div className="seg">
        <button type="button" aria-pressed={!own} onClick={() => setOwn(false)}>{t("kindBank")}</button>
        <button type="button" aria-pressed={own} onClick={() => setOwn(true)}>{t("kindOwn")}</button>
      </div>
      <label>
        {t("topic")}
        <select value={form.topicId} onChange={(e) => upd({ topicId: e.target.value })}>
          {TOPICS.map((tp) => (
            <option key={tp.id} value={tp.id}>
              {tp.letter} · {tr(tp.title, lang)}
            </option>
          ))}
        </select>
      </label>
      <div className="form-row">
        {own ? (
          <label>
            {t("answer")}
            <input inputMode="decimal" value={form.answer} onChange={(e) => upd({ answer: e.target.value })} required />
          </label>
        ) : (
          <label>
            {t("howMany")}
            <input type="number" min={1} max={20} value={form.count} onChange={(e) => upd({ count: Number(e.target.value) })} />
          </label>
        )}
        <label>
          {t("due")}
          <input type="date" min={todayISO()} value={form.due} onChange={(e) => upd({ due: e.target.value })} />
        </label>
      </div>
      {own && (
        <>
          <label>
            {t("taskText")}
            <textarea rows={3} maxLength={600} value={form.text} onChange={(e) => upd({ text: e.target.value })} required />
          </label>
          <label>
            {t("hint")}
            <input maxLength={300} value={form.hint} onChange={(e) => upd({ hint: e.target.value })} />
          </label>
        </>
      )}
      <div className="btns">
        <button className="btn btn-primary" disabled={busy}>{t("assign")}</button>
      </div>
      {note && <p className="ok-text" role="status">{t(note)}</p>}
    </form>
  );
}
