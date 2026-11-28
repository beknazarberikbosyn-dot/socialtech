import { useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { GOAL_TARGETS, topicById, tr } from "../data/graph";
import { useT } from "../i18n";
import { answerStep, nextStep, startDiagnostic, summarize, type DiagState } from "../lib/diagnostic";
import { updateTheta } from "../lib/mastery";
import { setState, uid, useStore } from "../lib/store";
import { TaskCard } from "../components/TaskCard";
import { BridgeMap } from "../components/BridgeMap";
import { WellbeingCheck } from "../components/WellbeingCheck";

export function Diagnostic() {
  const { t, lang } = useT();
  const profile = useStore((s) => s.profile);
  const theta = useStore((s) => s.theta);
  const saved = useStore((s) => s.diagnostic);
  const [running, setRunning] = useState(false);
  const [ds, setDs] = useState<DiagState | null>(null);
  const [pendingDs, setPendingDs] = useState<DiagState | null>(null);

  const step = useMemo(() => (ds ? nextStep({ ...ds, stack: [...ds.stack] }) : null), [ds]);

  if (!profile) return <Navigate to="/start" replace />;

  const begin = () => {
    setDs(startDiagnostic(GOAL_TARGETS[profile.goal]));
    setPendingDs(null);
    setRunning(true);
  };

  const onResult = (correct: boolean) => {
    if (!ds || !step) return;
    setState((s) => ({
      theta: { ...s.theta, [step.topicId]: updateTheta(s.theta[step.topicId] ?? 0, step.task.difficulty, correct) },
      answers: [...s.answers, { id: uid(), taskId: step.task.id, topicId: step.topicId, correct, hintsUsed: 0, at: new Date().toISOString(), synced: false }],
    }));
    setPendingDs(answerStep(ds, step, correct));
  };

  const goNext = () => {
    if (!pendingDs) return;
    const done = !nextStep({ ...pendingDs, stack: [...pendingDs.stack] });
    if (done) {
      const sum = summarize(pendingDs);
      setState({ diagnostic: { at: new Date().toISOString(), rootGaps: sum.rootGaps, chains: sum.chains, asked: pendingDs.asked } });
      setRunning(false);
    }
    setDs(pendingDs);
    setPendingDs(null);
  };

  // Result screen (also shown when revisiting after a finished run).
  if (!running && saved) {
    const hl = saved.chains.flat();
    return (
      <div className="stack">
        <h1>{t("diagDone")}</h1>
        {saved.rootGaps.length === 0 ? (
          <p className="card">{t("diagNoGaps")}</p>
        ) : (
          <div className="grid2">
            {saved.chains.map((chain, i) => (
              <article key={chain[0]} className="card root-card tilt" data-reveal style={{ ["--i" as string]: i }}>
                <span className="tag tag-gap">{t("rootGap")}</span>
                <h3>{tr(topicById(chain[0]).title, lang)}</h3>
                <p className="muted small">{t("chain")}:</p>
                <ol className="chain">
                  {chain.map((id, k) => (
                    <li key={id} className={id === chain[0] ? "chain-root" : ""} style={{ ["--k" as string]: chain.length - k }}>
                      {tr(topicById(id).title, lang)} <small>{topicById(id).grade} кл</small>
                    </li>
                  ))}
                </ol>
              </article>
            ))}
          </div>
        )}
        <BridgeMap theta={theta} rootGaps={saved.rootGaps} highlight={hl} />
        <div className="row">
          <Link to="/plan" className="btn btn-primary">{t("seePlan")}</Link>
          <Link to="/map" className="btn btn-ghost">{t("seeBridge")}</Link>
          <button className="btn btn-ghost" onClick={begin}>{t("restart")}</button>
        </div>
      </div>
    );
  }

  if (!running || !ds || !step) {
    return (
      <div className="narrow stack">
        <h1>{t("diagTitle")}</h1>
        <WellbeingCheck />
        <p className="lead">{t("diagIntro")}</p>
        <button className="btn btn-primary btn-lg" onClick={begin}>{t("ctaDiag")}</button>
      </div>
    );
  }

  const progress = Math.min(100, (ds.asked / ds.maxQuestions) * 100);
  return (
    <div className="narrow stack">
      <div className="diag-top">
        <span className="muted">{t("question")} {ds.asked + 1}</span>
        <div className="bar"><i style={{ width: `${progress}%` }} /></div>
      </div>
      <div className="topic-line" key={step.topicId}>
        {step.parent && <span className="going-down">↓ {t("diagGoingDown")}</span>}
        <strong>{tr(topicById(step.topicId).title, lang)}</strong>
        <small className="muted"> · {topicById(step.topicId).grade} кл</small>
      </div>
      <TaskCard key={step.task.id + ds.asked} task={step.task} onResult={onResult} allowSkip />
      {pendingDs && (
        <button className="btn btn-primary" onClick={goNext}>
          {t("next")}
        </button>
      )}
    </div>
  );
}
