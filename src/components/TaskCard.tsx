import { useEffect, useRef, useState } from "react";
import { tr, type Task } from "../data/graph";
import { useT } from "../i18n";
import { isCorrect } from "../lib/tasks";
import { confetti } from "../lib/fx";

type Props = {
  task: Task;
  onResult: (correct: boolean, raw: string) => void;
  allowSkip?: boolean;
  locked?: boolean;
  footer?: React.ReactNode;
};

export function speak(text: string, lang: string) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === "kk" ? "kk-KZ" : lang === "en" ? "en-US" : "ru-RU";
  u.rate = 0.95;
  speechSynthesis.speak(u);
}

export function TaskCard({ task, onResult, allowSkip, locked, footer }: Props) {
  const { t, lang } = useT();
  const [value, setValue] = useState("");
  const [verdict, setVerdict] = useState<null | boolean>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setValue("");
    setVerdict(null);
  }, [task.id]);

  const text = tr(task.text, lang);
  const submit = (raw = value) => {
    if (verdict !== null || raw === "") return;
    const ok = isCorrect(task, raw);
    setVerdict(ok);
    if (ok && ref.current) {
      const r = ref.current.getBoundingClientRect();
      confetti(r.left + r.width / 2, r.top + r.height * 0.45);
    }
    onResult(ok, raw);
  };

  return (
    <div ref={ref} className={`task glow ${verdict === true ? "is-right" : verdict === false ? "is-wrong" : ""}`}>
      <div className="task-head">
        {task.pisa && <span className="tag tag-pisa">{t("pisaTag")}</span>}
        <button className="icon-btn" onClick={() => speak(text, lang)} aria-label={t("listen")} title={t("listen")}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round"/></svg>
        </button>
      </div>
      <p className="task-text">{text}</p>

      {task.kind === "choice" ? (
        <div className="choices">
          {task.choices!.map((c, i) => (
            <button
              key={i}
              className={`choice ${value === String(i) ? "picked" : ""} ${verdict !== null && i === task.answer ? "answer" : ""}`}
              disabled={verdict !== null || locked}
              onClick={() => {
                setValue(String(i));
                submit(String(i));
              }}
            >
              <span className="choice-letter">{"ABCD"[i]}</span>
              {c}
            </button>
          ))}
        </div>
      ) : (
        <form
          className="answer-row"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <input
            inputMode="decimal"
            placeholder={t("yourAnswer")}
            value={value}
            disabled={verdict !== null || locked}
            onChange={(e) => setValue(e.target.value)}
            aria-label={t("yourAnswer")}
          />
          <button className="btn btn-primary" disabled={verdict !== null || !value || locked}>
            {t("check")}
          </button>
        </form>
      )}

      {allowSkip && verdict === null && (
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => {
            setVerdict(false);
            onResult(false, "");
          }}
        >
          {t("dontKnow")}
        </button>
      )}

      {verdict !== null && (
        <div className={`verdict ${verdict ? "ok" : "bad"}`} role="status">
          <span className="verdict-icon" aria-hidden="true">{verdict ? "✓" : "↺"}</span>
          <strong>{verdict ? t("correct") : t("wrong")}</strong>
          {verdict && <span> {tr(task.explanation, lang)}</span>}
        </div>
      )}
      {footer}
    </div>
  );
}
