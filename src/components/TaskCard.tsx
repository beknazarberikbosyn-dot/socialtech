import { useEffect, useState } from "react";
import { topicById, tr, type Task } from "../data/graph";
import { gradeLabel, useT } from "../i18n";
import { isCorrect } from "../lib/tasks";
import { Mark, Pict, PartTag, Stamp, useTopicName } from "./Fx";

type Props = {
  task: Task;
  onResult: (correct: boolean, raw: string) => void;
  allowSkip?: boolean;
  locked?: boolean;
  footer?: React.ReactNode;
  /** Show the topic tag (letter + name) in the header. */
  topicTag?: boolean;
  /** Caption after the topic tag, e.g. «задание 1 из 4». */
  meta?: string;
  /** Show the verdict card (practice). The diagnostic moves on instead. */
  showVerdict?: boolean;
  /** Extra content inside the right/wrong card (buttons). */
  verdictActions?: React.ReactNode;
};

export function speak(text: string, lang: string) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === "kk" ? "kk-KZ" : lang === "en" ? "en-US" : "ru-RU";
  u.rate = 0.95;
  speechSynthesis.speak(u);
}

export function TaskCard({ task, onResult, allowSkip, locked, footer, topicTag, meta, showVerdict = true, verdictActions }: Props) {
  const { t, f, lang } = useT();
  const name = useTopicName();
  const [value, setValue] = useState("");
  const [verdict, setVerdict] = useState<null | boolean>(null);

  useEffect(() => {
    setValue("");
    setVerdict(null);
  }, [task.id]);

  const text = tr(task.text, lang);
  const topic = topicById(task.topicId);
  const submit = (raw = value) => {
    if (verdict !== null || raw === "") return;
    const ok = isCorrect(task, raw);
    setVerdict(ok);
    onResult(ok, raw);
  };

  return (
    <div className="task">
      {(topicTag || meta) && (
        <div className="qmeta">
          {topicTag && (
            <span className="topic-tag">
              <span className="part">{topic.letter}</span>
              <span>{name(topic.id)}</span>
              {verdict === true && <Stamp />}
            </span>
          )}
          {meta && <span className="cap">{meta}</span>}
        </div>
      )}
      <div className="qmeta">
        {task.pisa && <span className="tag">{t("pisaTag")}</span>}
        <button type="button" className="listen" onClick={() => speak(text, lang)}>
          <Pict name="speak" />
          <span>{t("listen")}</span>
        </button>
      </div>
      <p className="task-text">{text}</p>

      {task.kind === "choice" ? (
        <>
          <p className="cap">{t("pick")}</p>
          <div className="choices">
            {task.choices!.map((c, i) => (
              <button
                type="button"
                key={i}
                aria-pressed={value === String(i)}
                className={`choice ${verdict !== null && showVerdict && i === task.answer ? "answer" : ""}`}
                disabled={verdict !== null || locked}
                onClick={() => {
                  setValue(String(i));
                  submit(String(i));
                }}
              >
                {c}
              </button>
            ))}
          </div>
        </>
      ) : (
        <form
          className="answer"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <label>
            <span className="cap">{t("yourAnswer")}</span>
            <input
              inputMode="decimal"
              autoComplete="off"
              value={value}
              disabled={verdict !== null || locked}
              onChange={(e) => setValue(e.target.value)}
            />
          </label>
          <button className="btn btn-primary" disabled={verdict !== null || !value || locked}>
            {t("check")}
          </button>
        </form>
      )}

      {allowSkip && verdict === null && (
        <div className="btns">
          <button
            type="button"
            className="btn btn-quiet"
            onClick={() => {
              setVerdict(false);
              onResult(false, "");
            }}
          >
            {t("dontKnow")}
          </button>
        </div>
      )}

      {showVerdict && verdict === false && (
        <div className="fb wrong fade" role="status">
          <h4>
            <Mark state="shaky" />
            <span>{t("wrong")}</span>
          </h4>
          <p className="small">{f("wrongFb", { a: value })}</p>
          {verdictActions}
        </div>
      )}
      {showVerdict && verdict === true && (
        <div className="fb right fade" role="status">
          <h4>
            <Mark state="solid" />
            <span>{t("correct")}</span>
          </h4>
          <p className="small">
            {tr(task.explanation, lang)} {f("rightFb", { l: topic.letter })}
          </p>
          <div className="phone-only fbpart">
            <PartTag id={topic.id} state="closed" sub={`${gradeLabel(topic.grade, lang)} · ${t("lvl_closed")}`} wire={false} />
            <Stamp delay={400} />
          </div>
          {verdictActions}
        </div>
      )}
      {footer}
    </div>
  );
}
