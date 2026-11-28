import { useT } from "../i18n";
import { setState, todayISO, useStore } from "../lib/store";

const FACES = ["😣", "😕", "😐", "🙂", "😄"];

export function WellbeingCheck() {
  const { t } = useT();
  const today = useStore((s) => s.wellbeing.find((w) => w.date === todayISO()));

  const pick = (value: 1 | 2 | 3 | 4 | 5) =>
    setState((s) => ({
      wellbeing: [...s.wellbeing.filter((w) => w.date !== todayISO()), { date: todayISO(), value }],
    }));

  return (
    <section className="card wellbeing" data-mood={today?.value ?? 0}>
      <div>
        <h3>{t("wbTitle")}</h3>
        <p className="muted small">{t("wbNote")}</p>
      </div>
      <div className="faces" role="radiogroup" aria-label={t("wbTitle")}>
        {FACES.map((f, i) => (
          <button
            key={i}
            role="radio"
            aria-checked={today?.value === i + 1}
            className={`face ${today?.value === i + 1 ? "on" : ""}`}
            onClick={() => pick((i + 1) as 1 | 2 | 3 | 4 | 5)}
          >
            <span className="face-emoji" aria-hidden="true">{f}</span>
            <small>{i + 1}</small>
          </button>
        ))}
      </div>
      {today && today.value <= 2 && <p className="note-soft">{t("wbLow")}</p>}
    </section>
  );
}
