import { Transfer } from "../components/Transfer";
import { mistake } from "../lib/mistake";
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { TOPICS, topicById, tr, type Task } from "../data/graph";
import { freshTask, seenKeys } from "../data/gen";
import { gradeLabel, localeOf, useT } from "../i18n";
import { isoDay } from "../lib/dates";
import { masteryPct, nextLessonDifficulty } from "../lib/mastery";
import { currentLevels, getState, setState, todayISO, useLevels, useStore, withAnswer } from "../lib/store";
import { isDue, LESSON_TASKS, REVIEW_TASKS, stepOf } from "../lib/study";
import { customToTask } from "../lib/tasks";
import { askTutor, type TutorReply } from "../lib/tutor";
import { TaskCard } from "../components/TaskCard";
import { Mark, PartTag, Pict, Stamp, Wires, type PartState } from "../components/Fx";

type D = -1 | 0 | 1;

/** The teacher's own tasks first, then tasks the student has not seen yet. */
function pickTask(topicId: string, d: D): Task {
  const s = getState();
  const tried = s.answers.filter((a) => a.topicId === topicId).map((a) => a.taskId);
  const own = s.customTasks.find((c) => c.topicId === topicId && !tried.includes(c.id));
  return own ? customToTask(own) : freshTask(topicId, d, seenKeys(tried), Math.floor(Math.random() * 900_000));
}

export function Practice() {
  const { topicId = "" } = useParams();
  return TOPICS.some((x) => x.id === topicId) ? <Lesson topicId={topicId} /> : <p className="wrap">404</p>;
}

function Lesson({ topicId }: { topicId: string }) {
  const { t, f, lang } = useT();
  const topic = topicById(topicId);
  const theta = useStore((s) => s.theta[topicId] ?? 0);
  const levels = useLevels();
  const answers = useStore((s) => s.answers);
  const history = useStore((s) => s.history[topicId]);
  const diag = useStore((s) => s.diagnostic);
  const closedGaps = useStore((s) => s.closedGaps);
  const [d, setD] = useState<D>(() => ({ unknown: 0, shaky: 0, gap: -1, solid: 1 } as const)[currentLevels()[topicId]]);
  const [task, setTask] = useState<Task>(() => pickTask(topicId, d));
  const [hints, setHints] = useState(0);
  const [openedRung, setOpenedRung] = useState(0);
  const [lastAnswer, setLastAnswer] = useState("");
  const [answered, setAnswered] = useState<null | boolean>(null);
  const [firstTry, setFirstTry] = useState(true);
  const [tutor, setTutor] = useState<TutorReply | null>(null);
  const [thinking, setThinking] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [offlineNote, setOfflineNote] = useState(false);
  // a review stays a review for the whole visit, even after its last task moves the schedule
  const [size] = useState(() => (stepOf(history) === "review" && isDue(history, todayISO()) ? REVIEW_TASKS : LESSON_TASKS));

  const today = useMemo(() => {
    const day = todayISO();
    const mine = answers.filter((a) => a.topicId === topicId && (a.phase ?? "practice") === "practice" && isoDay(new Date(a.at)) === day);
    return { done: new Set(mine.map((a) => a.taskId)).size, right: new Set(mine.filter((a) => a.correct).map((a) => a.taskId)).size };
  }, [answers, topicId]);

  const onResult = (correct: boolean, raw: string) => {
    setAnswered(correct);
    setLastAnswer(raw);
    setState((s) => withAnswer(s, { task, correct, raw, hintsUsed: hints, phase: "practice" }));
    if (firstTry) setD((x) => nextLessonDifficulty(x, correct, hints));
    setFirstTry(false);
  };

  const next = () => {
    setTask(pickTask(topicId, d));
    setHints(0);
    setOpenedRung(0);
    setAnswered(null);
    setFirstTry(true);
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
    const n = Math.min(3, hints + 1);
    setOpenedRung(n);
    setHints(n);
  };

  const ask = async () => {
    setThinking(true);
    const r = await askTutor(task, lastAnswer, hints, lang);
    if (r.source === "ai") {
      setTutor(r);
      setOfflineNote(false);
      setHints((h) => Math.max(1, h)); // a tutor's question is help too
    } else {
      // No network or no key: open the next pre-generated hint instead.
      setTutor(null);
      setOfflineNote(true);
      openRung();
    }
    setThinking(false);
  };

  const m = masteryPct(theta);
  const lvl = levels[topicId];
  const isRoot = !!diag?.rootGaps.includes(topicId);
  const closed = closedGaps.includes(topicId) && lvl !== "gap";
  const myState: PartState = closed ? "closed" : isRoot && lvl !== "solid" ? "root" : lvl;
  // The part this one holds: prefer the next topic up the diagnostic chain.
  const chain = diag?.chains.find((c) => c.includes(topicId));
  const aboveId = (chain && chain[chain.indexOf(topicId) + 1]) || TOPICS.find((x) => x.prereqs.includes(topicId))?.id;
  const aboveLvl = aboveId ? levels[aboveId] : "unknown";
  const word = (st: PartState) => t(st === "now" || st === "socket" || st === "held" ? "lvl_unknown" : (`lvl_${st}` as const));

  const step = stepOf(history);
  const due = isDue(history, todayISO());
  const finished = today.done >= size;
  const canCheck = step === "control" || (step === "delayed" && due);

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
            {(finished || canCheck) && (
              <div className="panel active" role="status" style={{ marginBottom: 16 }}>
                {finished && <p className="step-title">{f("lessonDone", { r: today.right, n: today.done })}</p>}
                {canCheck && <p>{t(step === "control" ? "ctlReady" : "dlyReady")}</p>}
                {finished && !canCheck && step && history?.nextReviewAt && (
                  <p className="small">{f("nextStepOn", { k: t(step), d: new Date(`${history.nextReviewAt}T12:00`).toLocaleDateString(localeOf(lang), { day: "numeric", month: "long" }) })}</p>
                )}
                <div className="btns">
                  {canCheck && <Link to={`/check/${topicId}`} className="btn btn-primary">{t("takeCheck")}</Link>}
                  <Link to="/plan" className="btn">{t("toPlan")}</Link>
                </div>
              </div>
            )}
            <ol className="rail">
              <li className="step">
                <span className={`num ${answered === true ? "done" : "now"}`}>1</span>
                <div className="panel">
                  <TaskCard
                    key={`${task.id}-${attempt}`}
                    task={task}
                    onResult={onResult}
                    topicTag
                    meta={task.id.startsWith("c") ? t("ownTask") : f("lessonOf", { n: today.done, m: size })}
                    verdictActions={
                      <div className="btns">
                        {answered === false && (
                          <>
                            {task.kind === "num" && <span role="status">{mistake(tr(task.text, lang), lastAnswer, task.answer)?.[lang]}</span>}
                            <button type="button" className="btn" onClick={retry}>{t("retry")}</button>
                          </>
                        )}
                        <button type="button" className="btn btn-primary" onClick={next}>{t("next")}</button>
                      </div>
                    }
                  />
                  {answered === true && <Transfer key={task.id} source={task} />}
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
          </div>

          <div className="page-r">
            <figure className="plate">
              <div className="wired">
                <Wires edges={aboveId ? [{ lo: topicId, hi: aboveId, broken: myState === "root" || myState === "gap" }] : []} />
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
                      <Stamp press={false} />
                    </div>
                  )}
                </div>
              </div>
              <figcaption className="cap" style={{ marginTop: 14 }}>
                <b>{f("fig", { n: 4 })}</b> {t("fig4")}
              </figcaption>
            </figure>
            <div className="panel flat" style={{ marginTop: 20 }}>
              <p>
                <span className={`state ${lvl}`}>
                  <Mark state={lvl} />
                  {word(lvl)}
                </span>
              </p>
              <p className="small muted">{t("evNote")}</p>
              <div className="mastery" style={{ marginTop: 10 }}>
                <span className="cap">{t("mastery")}</span>
                <b>{m}%</b>
                <div className="bar" role="img" aria-label={`${m}%`}>
                  <i className={`fill-${lvl === "unknown" ? "shaky" : lvl}`} style={{ width: `${m}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
