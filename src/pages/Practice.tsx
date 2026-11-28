import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { TOPICS, topicById, tr, type Task } from "../data/graph";
import { gradeLabel, useT } from "../i18n";
import { levelOf, masteryPct, targetDifficulty, updateTheta } from "../lib/mastery";
import { setState, uid, useStore } from "../lib/store";
import { allTasks } from "../lib/tasks";
import { askTutor, type TutorReply } from "../lib/tutor";
import { TaskCard } from "../components/TaskCard";
import { Mark, PartTag, Pict, Stamp, Wires, type PartState } from "../components/Fx";

function pickTask(pool: Task[], theta: number, done: Set<string>): Task | undefined {
  const fresh = pool.filter((t) => !done.has(t.id));
  const list = fresh.length ? fresh : pool;
  const want = targetDifficulty(theta);
  return [...list].sort((a, b) => Math.abs(a.difficulty - want) - Math.abs(b.difficulty - want))[0];
}

export function Practice() {
  const { topicId = "" } = useParams();
  const { t, f, lang } = useT();
  const custom = useStore((s) => s.customTasks);
  const theta = useStore((s) => s.theta[topicId] ?? 0);
  const tested = useStore((s) => s.theta[topicId] !== undefined);
  const allTheta = useStore((s) => s.theta);
  const diag = useStore((s) => s.diagnostic);
  const closedGaps = useStore((s) => s.closedGaps);
  const pool = useMemo(() => allTasks(custom).filter((x) => x.topicId === topicId), [custom, topicId]);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [task, setTask] = useState<Task | undefined>(() => pickTask(pool, theta, new Set()));
  const [hints, setHints] = useState(0);
  const [openedRung, setOpenedRung] = useState(0);
  const [lastAnswer, setLastAnswer] = useState("");
  const [answered, setAnswered] = useState<null | boolean>(null);
  const [tutor, setTutor] = useState<TutorReply | null>(null);
  const [thinking, setThinking] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [offlineNote, setOfflineNote] = useState(false);
  const [justClosed, setJustClosed] = useState(false);

  const topic = TOPICS.find((x) => x.id === topicId);
  if (!topic) return <p className="wrap">404</p>;

  const onResult = (correct: boolean, raw: string) => {
    if (!task) return;
    setAnswered(correct);
    setLastAnswer(raw);
    setState((s) => {
      const prev = s.theta[topicId] ?? 0;
      const next = updateTheta(prev, task.difficulty, correct, hints);
      const closesNow = prev < 0 && next >= 0 && !s.closedGaps.includes(topicId);
      if (closesNow) setJustClosed(true);
      const closed = closesNow ? [...s.closedGaps, topicId] : s.closedGaps;
      return {
        theta: { ...s.theta, [topicId]: next },
        closedGaps: closed,
        answers: [...s.answers, { id: uid(), taskId: task.id, topicId, correct, hintsUsed: hints, at: new Date().toISOString(), synced: false }],
      };
    });
  };

  const next = () => {
    if (!task) return;
    const d = new Set(done).add(task.id);
    setDone(d);
    setTask(pickTask(pool, theta, d));
    setHints(0);
    setOpenedRung(0);
    setAnswered(null);
    setTutor(null);
    setOfflineNote(false);
    setLastAnswer("");
    setAttempt((a) => a + 1);
  };

  const retry = () => {
    // Same task again after a wrong answer, with the hint ladder available.
    setAnswered(null);
    setAttempt((a) => a + 1);
  };

  const openRung = () => {
    setHints((h) => {
      const n = Math.min(3, h + 1);
      setOpenedRung(n);
      return n;
    });
  };

  const ask = async () => {
    if (!task) return;
    setThinking(true);
    const r = await askTutor(task, lastAnswer, hints, lang);
    if (r.source === "ai") {
      setTutor(r);
      setOfflineNote(false);
    } else {
      // No network or no key: open the next pre-generated hint instead.
      setTutor(null);
      setOfflineNote(true);
      openRung();
    }
    setThinking(false);
  };

  const m = masteryPct(theta);
  const lvl = levelOf(tested ? theta : undefined);
  const isRoot = !!diag?.rootGaps.includes(topicId);
  const closed = closedGaps.includes(topicId) && lvl !== "gap";
  const fill = lvl === "unknown" ? "shaky" : lvl;
  const myState: PartState = closed ? "closed" : isRoot ? "root" : lvl;
  // The part this one holds: prefer the next topic up the diagnostic chain.
  const chain = diag?.chains.find((c) => c.includes(topicId));
  const aboveId = (chain && chain[chain.indexOf(topicId) + 1]) || TOPICS.find((x) => x.prereqs.includes(topicId))?.id;
  const aboveLvl = aboveId ? levelOf(allTheta[aboveId]) : "unknown";
  const word = (st: PartState) => t(st === "now" || st === "socket" || st === "held" ? "lvl_unknown" : (`lvl_${st}` as const));
  const tasksTotal = pool.length;
  const taskNo = Math.min(done.size + 1, tasksTotal);

  return (
    <section className="sheet" aria-labelledby="h4p">
      <div className="wrap">
        <div className="sheet-head">
          <span className="sheet-no">{f("sheet", { n: 4 })}</span>
          <h1 id="h4p">{tr(topic.title, lang)}</h1>
          <Link className="cap" to="/map">← {t("backToMap")}</Link>
        </div>
        <div className="spread">
          <div className="page-l act">
            {!task ? (
              <p className="panel">{t("noTasks")}</p>
            ) : (
              <ol className="rail">
                <li className="step">
                  <span className={`num ${answered === true ? "done" : "now"}`}>1</span>
                  <div className="panel">
                    <TaskCard
                      key={`${task.id}-${attempt}`}
                      task={task}
                      onResult={onResult}
                      topicTag
                      meta={f("taskOf", { n: taskNo, m: tasksTotal })}
                      verdictActions={
                        <div className="btns">
                          {answered === false && (
                            <button type="button" className="btn" onClick={retry}>{t("retry")}</button>
                          )}
                          <button type="button" className="btn btn-primary" onClick={next}>{t("next")}</button>
                          {answered === true && <Link to="/plan" className="btn btn-quiet">{t("toPlan")}</Link>}
                        </div>
                      }
                    />
                  </div>
                </li>
                <li className="step">
                  <span className="num">2</span>
                  <div className="panel flat">
                    <p className="step-title">{f("hintTitle", { n: hints })}</p>
                    <ol className="ladder">
                      {task.hints.map((h, i) => {
                        const open = i < hints;
                        return (
                          <li key={i} className={`${open ? "open" : "shut"}${open && openedRung === i + 1 ? " fade" : ""}`}>
                            <span className="rung">{i + 1}</span>
                            <span>{open ? tr(h, lang) : t("hintShut")}</span>
                          </li>
                        );
                      })}
                    </ol>
                    {hints < 3 && (
                      <div className="btns">
                        <button type="button" className="btn" onClick={openRung}>{f("openRung", { n: hints + 1 })}</button>
                      </div>
                    )}
                    {answered === false && hints >= 3 && (
                      <div className="fb fade">
                        <h4>{t("explanation")}</h4>
                        <p className="small">{tr(task.explanation, lang)}</p>
                      </div>
                    )}
                  </div>
                </li>
                <li className="step">
                  <span className="num">3</span>
                  <div className="panel flat">
                    <p className="step-title">{t("tutorStep")}</p>
                    <p className="small">{t("tutorNote")}</p>
                    {!tutor && (
                      <div className="btns">
                        <button type="button" className="btn" onClick={ask} disabled={thinking}>
                          <Pict name="point" />
                          <span>{t("askAi")}</span>
                        </button>
                      </div>
                    )}
                    {thinking && <p className="small muted">{t("aiThinking")}</p>}
                    {tutor && (
                      <div className="tutor fade" role="note" key={tutor.text}>
                        <Pict name="point" />
                        <div>
                          <span className="who">{t("tutorQ")}</span>
                          <p>{tutor.text}</p>
                        </div>
                      </div>
                    )}
                    {offlineNote && <p className="small">{t("aiOffline")}</p>}
                    <p className="cap">{t("aiOffline2")}</p>
                  </div>
                </li>
              </ol>
            )}
          </div>

          <div className="page-r">
            <figure className="plate">
              <div className="wired">
                <Wires edges={aboveId ? [{ lo: topicId, hi: aboveId, broken: myState === "root" || myState === "gap", anim: justClosed }] : []} />
                <div className="pfig" role="list">
                  {aboveId && (
                    <PartTag id={aboveId} state={aboveLvl} sub={`${gradeLabel(topicById(aboveId).grade, lang)} · ${word(aboveLvl)}`} style={{ gridRow: 1, gridColumn: 1 }} />
                  )}
                  <PartTag
                    id={topicId}
                    state={myState}
                    sub={`${gradeLabel(topic.grade, lang)} · ${word(myState)}`}
                    style={{ gridRow: aboveId ? 2 : 1, gridColumn: 1 }}
                  />
                  {closed && (
                    <div className="stamp-slot" style={{ gridRow: aboveId ? 2 : 1, gridColumn: 1 }}>
                      <Stamp press={justClosed} delay={400} />
                    </div>
                  )}
                </div>
              </div>
              <figcaption className="cap" style={{ marginTop: 14 }}>
                <b>{f("fig", { n: 4 })}</b> {t("fig4")}
              </figcaption>
            </figure>
            <div className="panel flat" style={{ marginTop: 20 }}>
              <div className="mastery">
                <span className="cap">{t("mastery")}</span>
                <b>{m}%</b>
                <div className="bar" role="img" aria-label={`${m}%, ${word(lvl)}`}>
                  <i className={`fill-${fill}`} style={{ width: `${m}%` }} />
                </div>
              </div>
              <p className="small" style={{ marginTop: 8 }}>
                <span className={`state ${lvl}`}>
                  <Mark state={lvl} />
                  {word(lvl)}
                </span>{" "}
                · {lvl === "solid" ? t("mAfter") : f("mBefore", { n: Math.max(0, 70 - m) })}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
