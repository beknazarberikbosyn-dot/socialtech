import { useT } from "../i18n";
import { setState, todayISO, useStore } from "../lib/store";
import { Face, Pict } from "./Fx";

export function WellbeingCheck({ id }: { id?: string }) {
  const { t, f } = useT();
  const today = useStore((s) => s.wellbeing.find((w) => w.date === todayISO()));

  const shared = useStore((s) => !!s.membership?.shareWellbeing);

  const pick = (value: 1 | 2 | 3 | 4 | 5) =>
    setState((s) => ({
      wellbeing: [...s.wellbeing.filter((w) => w.date !== todayISO()), { date: todayISO(), value }],
    }));

  return (
    <section className="wellbeing" id={id} aria-labelledby={id ? `${id}-h` : undefined}>
      <h3 id={id ? `${id}-h` : undefined}>{t("wbTitle")}</h3>
      <p className="small muted">{t(shared ? "wbNoteShared" : "wbNote")}</p>
      <div className="faces" role="radiogroup" aria-label={t("wbTitle")}>
        {([1, 2, 3, 4, 5] as const).map((n) => (
          <button key={n} type="button" role="radio" aria-checked={today?.value === n} aria-label={f("faceOf", { n })} className="face" onClick={() => pick(n)}>
            <Face n={n} />
            {n}
          </button>
        ))}
      </div>
      {today && today.value <= 2 && (
        <div className="lowday fade">
          <Pict name="rest" style={{ color: "var(--ink)" }} />
          <p>{t("wbLow")}</p>
        </div>
      )}
    </section>
  );
}
