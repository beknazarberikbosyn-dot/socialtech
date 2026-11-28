import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { topicById, tr, type Task } from "../data/graph";
import { useT } from "../i18n";
import { masteryPct, targetDifficulty, updateTheta } from "../lib/mastery";
import { setState, uid, useStore } from "../lib/store";
import { allTasks } from "../lib/tasks";
import { askTutor, type TutorReply } from "../lib/tutor";
import { TaskCard } from "../components/TaskCard";
import { Dots } from "../components/Fx";

function pickTask(pool: Task[], theta: number, done: Set<string>): Task | undefined {
  const fresh = pool.filter((t) => !done.has(t.id));
  const list = fresh.length ? fresh : pool;
  const want = targetDifficulty(theta);
  return [...list].sort((a, b) => Math.abs(a.difficulty - want) - Math.abs(b.difficulty - want))[0];
}

export function Practice() {
  const { topicId = "" } = useParams();
  const { t, lang } = useT();
  const custom = useStore((s) => s.customTasks);
  const theta = useStore((s) => s.theta[topicId] ?? 0);
  const pool = useMemo(() => allTasks(custom).filter((x) => x.topicId === topicId), [custom, topicId]);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [task, setTask] = useState<Task | undefined>(() => pickTask(pool, theta, new Set()));
  const [hints, setHints] = useState(0);
  const [lastAnswer, setLastAnswer] = useState("");
  const [answered, setAnswered] = useState<null | boolean>(null);
  const [tutor, setTutor] = useState<TutorReply | null>(null);
  const [thinking, setThinking] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [offlineNote, setOfflineNote] = useState(false);

  const topic = topicById(topicId);
  if (!topic) return <p>404</p>;

  const onResult = (correct: boolean, raw: string) => {
    if (!task) return;
    setAnswered(correct);
    setLastAnswer(raw);
    setState((s) => {
      const prev = s.theta[topicId] ?? 0;
      const next = updateTheta(prev, task.difficulty, correct, hints);
      const closed = prev < 0 && next >= 0 && !s.closedGaps.includes(topicId) ? [...s.closedGaps, topicId] : s.closedGaps;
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
      setHints((h) => Math.min(3, h + 1));
    }
    setThinking(false);
  };

  const m = masteryPct(theta);

  return (
    <div className="practice">
      <div className="practice-main stack">
        <Link to="/map" className="link-quiet">← {t("backToMap")}</Link>
        <h1>{tr(topic.title, lang)}</h1>
        {!task ? (
          <p className="card">{t("noTasks")}</p>
        ) : (
          <>
            <TaskCard key={`${task.id}-${attempt}`} task={task} onResult={onResult} />
            {answered !== null && (
              <div className="row">
                {answered === false && <button className="btn btn-ghost" onClick={retry}>↺</button>}
                <button className="btn btn-primary" onClick={next}>{t("next")}</button>
              </div>
            )}
          </>
        )}
      </div>

      {task && (
        <aside className="practice-side stack">
          <div className="card mastery-card">
            <div className="mastery-head">
              <span className="muted small">{t("mastery")}</span>
              <b>{m}%</b>
            </div>
            <div className={`bar bar-${m < 45 ? "gap" : m < 70 ? "shaky" : "solid"}`}><i style={{ width: `${m}%` }} /></div>
          </div>

          <div className="card">
            <h3>{t("hint")}</h3>
            <ol className="hints">
              {task.hints.map((h, i) => (
                <li key={i} className={i < hints ? "open" : ""}>
                  {i < hints ? tr(h, lang) : <span className="muted">•••</span>}
                </li>
              ))}
            </ol>
            <div className="row">
              <button className="btn btn-ghost btn-sm" disabled={hints >= 3} onClick={() => setHints((h) => h + 1)}>
                {t("hint")} {Math.min(hints + 1, 3)}/3
              </button>
              <button className="btn btn-accent btn-sm" onClick={ask} disabled={thinking}>
                ✦ {t("askAi")}
              </button>
            </div>
            {thinking && <p className="muted small thinking"><Dots /> {t("aiThinking")}</p>}
            {tutor && (
              <div className="tutor-bubble" key={tutor.text}>
                <span className="tutor-ava" aria-hidden="true">✦</span>
                <p>{tutor.text}</p>
              </div>
            )}
            {offlineNote && <p className="muted small">✦ {t("aiOffline")}</p>}
          </div>
          {answered === false && hints >= 3 && (
            <div className="card">
              <h3>{t("explanation")}</h3>
              <p className="small">{tr(task.explanation, lang)}</p>
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
