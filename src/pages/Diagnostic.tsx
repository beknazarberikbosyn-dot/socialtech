import { useMemo, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { GOAL_TARGETS, topicById } from "../data/graph";
import { gradeLabel, useT } from "../i18n";
import { answerStep, nextStep, startDiagnostic, summarize, type DiagState } from "../lib/diagnostic";
import { seenKeys } from "../data/gen";
import { verdict } from "../lib/evidence";
import { getState, setState, uid, useStore, withAnswer } from "../lib/store";
import { TaskCard } from "../components/TaskCard";
import { WellbeingCheck } from "../components/WellbeingCheck";
import { HandHolds, Mark, PartTag, Wires, useTopicName, type Edge } from "../components/Fx";

type LogItem = { topicId: string; correct: boolean };

/** Grid row for the chain figure. On phones parts older than the last three are hidden,
 *  so they get a second, shifted row (--prow) and no empty rows are left at the top. */
const rowVars = (k: number, hidden: number) => ({ ["--row" as string]: k + 1, ["--prow" as string]: Math.max(1, k + 1 - hidden) }) as React.CSSProperties;

function GoingDown() {
  return (
    <svg aria-hidden="true" viewBox="0 0 18 18">
      <path d="M9 2 V15 M4 10 L9 15.4 L14 10" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Diagnostic() {
  const { t, f, lang } = useT();
  const nav = useNavigate();
  const name = useTopicName();
  const profile = useStore((s) => s.profile);
  const saved = useStore((s) => s.diagnostic);
  const closedGaps = useStore((s) => s.closedGaps);
  const [running, setRunning] = useState(false);
  const [ds, setDs] = useState<DiagState | null>(null);
  const [log, setLog] = useState<LogItem[]>([]);
  const [justDone, setJustDone] = useState(false);

  const [runId, setRunId] = useState("");

  const step = useMemo(() => (ds ? nextStep(ds) : null), [ds]);

  if (!profile) return <Navigate to="/start" replace />;

  const begin = () => {
    // tasks already seen anywhere in the app are not asked again
    setDs(startDiagnostic(GOAL_TARGETS[profile.goal], seenKeys(getState().answers.map((a) => a.taskId)), Math.floor(Math.random() * 900_000)));
    setRunId(uid());
    setLog([]);
    setJustDone(false);
    setRunning(true);
  };

  const onResult = (correct: boolean, raw: string) => {
    if (!ds || !step) return;
    setState((s) => withAnswer(s, { task: step.task, correct, raw, hintsUsed: 0, phase: "diag", checkId: runId }));
    const next = answerStep(ds, step, correct);
    setLog((l) => [...l, { topicId: step.topicId, correct }]);
    const done = !nextStep(next);
    if (done) {
      const sum = summarize(next);
      setState({ diagnostic: { at: new Date().toISOString(), rootGaps: sum.rootGaps, possible: sum.possible, status: sum.status, chains: sum.chains, asked: next.asked } });
      setRunning(false);
      setJustDone(true);
    }
    setDs(next);
  };

  const grade = (id: string) => gradeLabel(topicById(id).grade, lang);

  // ── Result: the root moment (also shown when revisiting after a finished run) ──
  if (!running && saved) {
    const chain = saved.chains[0];
    const rootId = chain?.[0];
    const confirmed = !!rootId && saved.rootGaps.includes(rootId);
    const checked = Object.entries(saved.status);
    const lvlOf = (id: string) => saved.status[id] ?? "gap";
    const closed = rootId ? closedGaps.includes(rootId) : false;
    const down = chain ? [...chain].reverse() : []; // target … root
    const edges: Edge[] = down.slice(1).map((id, i) => ({ lo: id, hi: down[i], broken: id === rootId && confirmed && !closed, anim: justDone }));
    return (
      <section className="sheet" aria-labelledby="h2d">
        <div className="wrap">
          <div className="sheet-head">
            <span className="sheet-no">{f("sheet", { n: 2 })}</span>
            <h1 id="h2d">{t("diagDone")}</h1>
          </div>
          <div className="spread">
            {rootId && (
              <figure className="plate page-l">
                <div className="wired">
                  <Wires edges={edges} />
                  <div className="chainfig" role="list">
                    {down.map((id, k) => {
                      const isRoot = id === rootId;
                      const row = rowVars(k, Math.max(0, down.length - 3));
                      if (isRoot && !closed) {
                        return [
                          <PartTag key={id} id={id} state="socket" className="rootsock" sub={t("empty")} style={row} />,
                          <div key="bringer" className={`bringer${justDone ? " bring" : ""}`} style={{ ...row, animationDelay: justDone ? "400ms" : undefined } as React.CSSProperties}>
                            <PartTag id={id} state="held" sub={grade(id)} wire={false} />
                            <HandHolds />
                          </div>,
                        ];
                      }
                      return (
                        <PartTag
                          key={id}
                          id={id}
                          state={isRoot ? "closed" : lvlOf(id)}
                          className={k < down.length - 3 ? "old" : ""}
                          sub={`${grade(id)} · ${isRoot ? t("lvl_closed") : t(`lvl_${lvlOf(id)}`)}`}
                          style={row}
                        />
                      );
                    })}
                  </div>
                </div>
                <figcaption className="cap" style={{ marginTop: 14 }}>
                  <b>{f("fig", { n: 2 })}</b> {t("fig2")}
                </figcaption>
              </figure>
            )}
            <div className="page-r act">
              <ol className="rail" aria-live="polite">
                {rootId ? (
                  <li className={`step${justDone ? " enter" : ""}`} style={justDone ? { animationDelay: "400ms" } : undefined}>
                    <span className="num rootn">{saved.asked + 1}</span>
                    <div className="panel rootp">
                      <div className="root-head">
                        <svg style={{ width: 48, height: 48, flex: "none" }} aria-hidden="true">
                          <use href="#m-root" />
                        </svg>
                        <p className="step-title">
                          {confirmed ? t("rootFound") : t("possRoot")} <span className="part" style={{ verticalAlign: 3 }}>{topicById(rootId).letter}</span> {name(rootId)} · {grade(rootId)}
                        </p>
                      </div>
                      <p>{confirmed ? f(topicById(rootId).prereqs.length ? "rootFoundText" : "rootBaseText", { l: topicById(rootId).letter }) : t("possText")}</p>
                      <div className="btns">
                        <Link to="/map" className="btn btn-primary">{t("seeBridge")}</Link>
                        <Link to={`/practice/${rootId}`} className="btn">{confirmed ? t("startFix") : t("startWith")}</Link>
                      </div>
                    </div>
                  </li>
                ) : (
                  <li className={`step${justDone ? " enter" : ""}`}>
                    <span className="num done">✓</span>
                    <div className="panel">
                      <p className="step-title">{t("diagNoGaps")}</p>
                      <p>{t("diagNoGapsText")}</p>
                    </div>
                  </li>
                )}
                {saved.chains.length > 0 && (
                  <li className="step">
                    <span className="num down">{saved.asked + 2}</span>
                    <div className="panel flat">
                      <p className="cap">{t("chain")}</p>
                      {saved.chains.map((c) => (
                        <ol key={c[0]} className="chain">
                          {[...c].reverse().map((id) => {
                            const r = id === c[0];
                            const done = r && closedGaps.includes(id);
                            return (
                              <li key={id} className={r && !done ? "r" : ""}>
                                <Mark state={r ? (done ? "solid" : saved.rootGaps.includes(id) ? "root" : "gap") : lvlOf(id)} />
                                <span className="part" style={{ width: 20, height: 20, fontSize: 11 }}>{topicById(id).letter}</span>
                                {name(id)}
                                <span className="g">{grade(id)}</span>
                              </li>
                            );
                          })}
                        </ol>
                      ))}
                    </div>
                  </li>
                )}
                <li className="step">
                  <span className="num">{saved.asked + (saved.chains.length ? 3 : 2)}</span>
                  <div className="panel flat">
                    {checked.length > 0 && (
                      <>
                        <p className="cap">{t("checkedTopics")}</p>
                        <ul className="states">
                          {checked.map(([id, l]) => (
                            <li key={id}>
                              <Mark state={l} />
                              <span>{topicById(id).letter} {name(id)}</span>
                              <span className="muted">{t(`lvl_${l}`)}</span>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                    <p className="small">{t("planText")}</p>
                    <div className="btns">
                      <button type="button" className="btn btn-primary" onClick={() => nav("/plan")}>{t("seePlan")}</button>
                      <button type="button" className="btn btn-quiet" onClick={begin}>{t("restart")}</button>
                    </div>
                  </div>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ── Intro ──
  if (!running || !ds || !step) {
    return (
      <section className="sheet" aria-labelledby="h2d">
        <div className="wrap">
          <div className="sheet-head">
            <span className="sheet-no">{f("sheet", { n: 2 })}</span>
            <h1 id="h2d">{t("diagTitle")}</h1>
          </div>
          <div className="spread">
            <div className="page-l act">
              <ol className="rail">
                <li className="step">
                  <span className="num">1</span>
                  <div className="panel">
                    <WellbeingCheck />
                  </div>
                </li>
                <li className="step">
                  <span className="num now">2</span>
                  <div className="panel active">
                    <p className="step-title">{t("diagTitle")}</p>
                    <p>{t("diagIntro")}</p>
                    <div className="btns">
                      <button type="button" className="btn btn-primary" onClick={begin}>{t("diagStart")}</button>
                    </div>
                  </div>
                </li>
              </ol>
            </div>
            <div className="page-r">
              <div className="panel flat">
                <Mark state="unknown" size={40} />
                <p className="step-title">{t("how1t")}</p>
                <p className="small">{t("fig2")}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ── Running: the walk-down, drawn as it happens ──
  const path: string[] = [step.topicId];
  for (let p = step.parent; p; p = ds.parents[p] ?? null) path.unshift(p);
  const last = path.length - 1;
  const cur = topicById(step.topicId);
  const untested = cur.prereqs.some((p) => !(p in ds.ev));
  const lvl = (id: string) => verdict(ds.ev[id] ?? []);
  const edges: Edge[] = path.slice(1).map((id, i) => ({ lo: id, hi: path[i], anim: i + 1 === last }));
  if (untested) edges.push({ lo: "__next", hi: step.topicId, dim: true });
  const prev = log[log.length - 1];

  return (
    <section className="sheet" aria-labelledby="h2d">
      <div className="wrap">
        <div className="sheet-head">
          <span className="sheet-no">{f("sheet", { n: 2 })}</span>
          <h1 id="h2d">{t("diagTitle")}</h1>
          <span className="cap">{f("qcount", { n: ds.asked + 1, max: ds.maxQuestions })}</span>
        </div>
        <div className="spread">
          <figure className="plate page-l">
            <div className="wired">
              <Wires edges={edges} />
              <div className="chainfig" role="list">
                {path.map((id, k) => (
                  <PartTag
                    key={id}
                    id={id}
                    state={k === last ? "now" : lvl(id)}
                    className={`${k === last && k > 0 ? "enter" : ""}${k < last - 2 ? " old" : ""}`}
                    sub={k === last ? `${grade(id)} · ${f("qn", { n: ds.asked + 1 })} · ${t("now")}` : `${grade(id)} · ${t(`lvl_${lvl(id)}`)}`}
                    style={rowVars(k, Math.max(0, last - 2))}
                  />
                ))}
                {untested && (
                  <div key={`sock-${step.topicId}`} className="pt socket enter" data-id="__next" style={rowVars(path.length, Math.max(0, last - 2))}>
                    <div className="pt-n">
                      <span className="part">?</span>
                      <span className="small">{t("nextSock")}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <figcaption className="cap" style={{ marginTop: 14 }}>
              <b>{f("fig", { n: 2 })}</b> {t("fig2")}
            </figcaption>
          </figure>
          <div className="page-r act">
            <p className="small muted" style={{ marginBottom: 16 }}>{t("diagIntroShort")}</p>
            <ol className="rail diag-rail" aria-live="polite">
              {log.map((l, k) => (
                <li key={k} className="step past">
                  <span className={`num ${l.correct ? "done" : "down"}`}>{k + 1}</span>
                  <div className="panel flat">
                    <p className="was">
                      <Mark state={l.correct ? "solid" : "gap"} />
                      <span>
                        <b>
                          {topicById(l.topicId).letter} {name(l.topicId)}
                        </b>{" "}
                        · {l.correct ? t("correct") : t("wrong")}
                      </span>
                    </p>
                  </div>
                </li>
              ))}
              <li key={`q-${ds.asked}`} className={`step${ds.asked > 0 ? " enter" : ""}`}>
                <span className="num now">{ds.asked + 1}</span>
                <div className="panel active">
                  {prev && !prev.correct && (
                    <p className="was phone-only">
                      <Mark state="gap" />
                      <span>
                        <b>{topicById(prev.topicId).letter} {name(prev.topicId)}</b> · {t("wrong")}. {t("wrongOk")}
                      </span>
                    </p>
                  )}
                  {step.nth > 1 && <p className="small">{step.nth === 3 ? t("why3") : ds.ev[step.topicId][0].ok ? t("why2ok") : t("why2bad")}</p>}
                  {step.parent && step.nth === 1 && (
                    <p className="going">
                      <GoingDown />
                      <span>{t("diagGoingDown")}</span> <span className="part">{cur.letter}</span>
                      <span>{name(cur.id)}</span>
                    </p>
                  )}
                  <TaskCard key={step.task.id + ds.asked} task={step.task} onResult={onResult} allowSkip showVerdict={false} />
                </div>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
