import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { errKey, localeOf, useT } from "../i18n";
import { progressOf } from "../lib/classroom";
import { setState, useStore } from "../lib/store";
import { ApiError, flushOutbox, joinClass, leaveClass } from "../lib/sync";
import { useTopicName } from "./Fx";

const codeOf = (e: unknown) => (e instanceof ApiError ? e.message : "other");

/** The student's side of a class: join by code, see what the server confirmed, leave. */
export function ClassPanel() {
  const { t, f } = useT();
  const { code: invited } = useParams();
  const m = useStore((s) => s.membership);
  const answers = useStore((s) => s.answers);
  const profileName = useStore((s) => s.profile?.name ?? "");
  const [code, setCode] = useState(invited?.toUpperCase() ?? "");
  const [name, setName] = useState(profileName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (job: () => Promise<string | null | void>) => {
    setBusy(true);
    setError(null);
    try {
      setError((await job()) ?? null);
    } catch (e) {
      setError(codeOf(e));
    }
    setBusy(false);
  };

  return (
    <div className="panel flat">
      <p className="cap">{t("myClass")}</p>
      {m ? (
        <>
          <p className="step-title">{f("joined", { c: m.className })}</p>
          <p className="small" data-testid="sent">{f("sentN", { n: answers.filter((a) => a.synced).length, m: answers.length })}</p>
          <label className="tick">
            <input type="checkbox" checked={m.shareWellbeing} onChange={(e) => setState((s) => ({ membership: s.membership && { ...s.membership, shareWellbeing: e.target.checked } }))} />
            <span>{t("shareWb")}</span>
          </label>
          <div className="btns">
            <button type="button" className="btn btn-sm" disabled={busy} onClick={() => run(flushOutbox)}>{t("sendNow")}</button>
            <button type="button" className="btn btn-sm btn-quiet" disabled={busy} onClick={() => confirm(t("leaveAsk")) && run(leaveClass)}>{t("leave")}</button>
          </div>
        </>
      ) : (
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => joinClass(code, name));
          }}
        >
          <p className="small">{t("joinText")}</p>
          <div className="form-row">
            <label>
              {t("classCode")}
              <input required value={code} maxLength={7} autoCapitalize="characters" autoComplete="off" spellCheck={false} onChange={(e) => setCode(e.target.value.toUpperCase())} />
            </label>
            <label>
              {t("nameForClass")}
              <input required value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
            </label>
          </div>
          <div className="btns">
            <button className="btn btn-primary" disabled={busy}>{t("join")}</button>
          </div>
          <p className="small muted">{t("localOnly")}</p>
        </form>
      )}
      {error && <p className="small err" role="alert">{t(errKey(error))}</p>}
    </div>
  );
}

/** Unfinished assignments from the teacher. */
export function Homework() {
  const { t, f, lang } = useT();
  const name = useTopicName();
  const list = useStore((s) => s.assignments);
  const answers = useStore((s) => s.answers);
  const open = list.map((a) => ({ a, p: progressOf(a, answers) })).filter(({ p }) => p.done < p.total);
  if (!open.length) return null;
  return (
    <div className="panel rootp" style={{ marginBottom: 16 }}>
      <p className="cap">{t("homework")}</p>
      <ul className="hw">
        {open.map(({ a, p }) => (
          <li key={a.id}>
            <Link to={`/practice/${a.topicId}`}>{name(a.topicId)}</Link>
            <span className="small">
              {p.done} / {p.total}
              {a.due && ` · ${f("dueBy", { d: new Date(`${a.due}T12:00`).toLocaleDateString(localeOf(lang), { day: "numeric", month: "short" }) })}`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
