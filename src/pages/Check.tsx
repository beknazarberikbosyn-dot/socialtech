import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { TOPICS, tr, type Task } from "../data/graph";
import { freshTask, seenKeys, taskKey } from "../data/gen";
import { localeOf, useT } from "../i18n";
import { getState, setState, todayISO, uid, useStore, withAnswer, withCheck } from "../lib/store";
import { CHECK_PASS, CHECK_TASKS, isDue, stepOf, type StepKind } from "../lib/study";
import { TaskCard } from "../components/TaskCard";
import { Stamp } from "../components/Fx";

/** Control test (after learning) and delayed test (two weeks later): four unseen tasks, no hints. */
export function Check() {
  const { topicId = "" } = useParams();
  const { t, f, lang } = useT();
  const history = useStore((s) => s.history[topicId]);
  const [run, setRun] = useState<{ id: string; kind: Exclude<StepKind, "review">; tasks: Task[] } | null>(null);
  const [marks, setMarks] = useState<boolean[]>([]);
  const topic = TOPICS.find((x) => x.id === topicId);
  if (!topic) return <p className="wrap">404</p>;

  const step = stepOf(history);
  // the control may be taken as soon as the topic is learnt; the delayed one only after the pause
  const ready = step === "control" || (step === "delayed" && isDue(history, todayISO()));
  const kind = run?.kind ?? (step === "delayed" ? "delayed" : "control");
  const over = !!run && marks.length === run.tasks.length;
  const right = marks.filter(Boolean).length;
  const passed = right >= CHECK_PASS;

  const begin = () => {
    const seen = seenKeys(getState().answers.map((a) => a.taskId));
    const tasks = CHECK_TASKS.map((d) => {
      const task = freshTask(topicId, d, seen, Math.floor(Math.random() * 900_000), true);
      seen.add(taskKey(task));
      return task;
    });
    setMarks([]);
    setRun({ id: uid(), kind, tasks });
  };

  const onResult = (correct: boolean, raw: string) => {
    if (!run) return;
    const list = [...marks, correct];
    setState((s) => withAnswer(s, { task: run.tasks[marks.length], correct, raw, hintsUsed: 0, phase: run.kind, checkId: run.id }));
    if (list.length === run.tasks.length) setState((s) => withCheck(s, topicId, list.filter(Boolean).length));
    setMarks(list);
  };

  return (
    <section className="sheet" aria-labelledby="hchk">
      <div className="wrap">
        <div className="sheet-head">
          <span className="sheet-no">{t(kind)}</span>
          <h1 id="hchk">{tr(topic.title, lang)}</h1>
        </div>
        <div className="spread">
          <div className="page-l act">
            {!run && ready && (
              <div className="panel active">
                <p>{t("checkIntro")}</p>
                <div className="btns">
                  <button type="button" className="btn btn-primary" onClick={begin}>{t("checkBegin")}</button>
                </div>
              </div>
            )}
            {!run && !ready && (
              <div className="panel">
                <p className="step-title">{t("checkNotYet")}</p>
                <p>
                  {step === "delayed" && history?.nextReviewAt
                    ? f("checkFrom", { d: new Date(`${history.nextReviewAt}T12:00`).toLocaleDateString(localeOf(lang), { day: "numeric", month: "long" }) })
                    : t("checkNotLearnt")}
                </p>
                <div className="btns">
                  <Link to={`/practice/${topicId}`} className="btn btn-primary">{t("practice")}</Link>
                  <Link to="/plan" className="btn">{t("seePlan")}</Link>
                </div>
              </div>
            )}
            {run && !over && (
              <div className="panel active">
                <TaskCard key={run.tasks[marks.length].id} task={run.tasks[marks.length]} onResult={onResult} allowSkip showVerdict={false} meta={f("taskOf", { n: marks.length + 1, m: run.tasks.length })} />
              </div>
            )}
            {run && over && (
              <div className={`panel ${passed ? "active" : ""}`} role="status">
                {passed && (
                  <div className="passmark">
                    <Stamp />
                  </div>
                )}
                <p className="step-title">{f(passed ? "checkPass" : "checkFail", { r: right })}</p>
                <p>{t(passed ? "checkPassText" : "checkFailText")}</p>
                <ol className="ladder">
                  {run.tasks.map((task, i) => (
                    <li key={task.id} className="open">
                      <span className="rung">{marks[i] ? "✓" : "–"}</span>
                      <span>
                        {tr(task.text, lang)} <b>{tr(task.explanation, lang)}</b>
                      </span>
                    </li>
                  ))}
                </ol>
                <div className="btns">
                  <Link to="/plan" className="btn btn-primary">{t("toPlan")}</Link>
                  <Link to="/me" className="btn">{t("navMe")}</Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
