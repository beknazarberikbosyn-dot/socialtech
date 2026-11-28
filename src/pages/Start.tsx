import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useT } from "../i18n";
import { setState, useStore, type Goal } from "../lib/store";

export function Start() {
  const { t } = useT();
  const nav = useNavigate();
  const existing = useStore((s) => s.profile);
  const defaultExam = `${new Date().getFullYear() + (new Date().getMonth() > 5 ? 1 : 0)}-06-10`;
  const [form, setForm] = useState({
    name: existing?.name ?? "",
    grade: existing?.grade ?? 10,
    school: existing?.school ?? "",
    goal: (existing?.goal ?? "ent") as Goal,
    targetScore: existing?.targetScore ?? 30,
    examDate: existing?.examDate ?? defaultExam,
  });
  const upd = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="narrow">
      <h1>{t("startTitle")}</h1>
      <form
        className="card form"
        onSubmit={(e) => {
          e.preventDefault();
          setState({ profile: { ...form, createdAt: existing?.createdAt ?? new Date().toISOString() } });
          nav("/diagnostic");
        }}
      >
        <label>
          {t("name")}
          <input required value={form.name} onChange={(e) => upd("name", e.target.value)} autoComplete="given-name" />
        </label>
        <div className="form-row">
          <label>
            {t("grade")}
            <select value={form.grade} onChange={(e) => upd("grade", Number(e.target.value))}>
              {[7, 8, 9, 10, 11].map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </label>
          <label>
            {t("school")}
            <input value={form.school} onChange={(e) => upd("school", e.target.value)} placeholder="Сарыкемер, СШ №2" />
          </label>
        </div>
        <fieldset>
          <legend>{t("goal")}</legend>
          <div className="seg">
            {([["ent", "goalEnt"], ["literacy", "goalLit"], ["review", "goalReview"]] as const).map(([g, k]) => (
              <button type="button" key={g} className={form.goal === g ? "on" : ""} onClick={() => upd("goal", g)}>
                {t(k)}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="form-row">
          <label>
            {t("targetScore")}: <b>{form.targetScore}</b>/50
            <input type="range" min={5} max={50} value={form.targetScore} onChange={(e) => upd("targetScore", Number(e.target.value))} />
          </label>
          <label>
            {t("examDate")}
            <input type="date" value={form.examDate} onChange={(e) => upd("examDate", e.target.value)} />
          </label>
        </div>
        <button className="btn btn-primary btn-lg">{t("continue")}</button>
      </form>
    </div>
  );
}
