import { Link, useNavigate } from "react-router-dom";
import { topicById } from "../data/graph";
import { gradeLabel, useT } from "../i18n";
import { useLevels, useStore } from "../lib/store";
import { BridgeMap, Legend } from "../components/BridgeMap";
import { useTopicName } from "../components/Fx";

export function MapPage() {
  const { t, f, lang } = useT();
  const nav = useNavigate();
  const name = useTopicName();
  const levels = useLevels();
  const diag = useStore((s) => s.diagnostic);
  const closed = useStore((s) => s.closedGaps);
  const confirmed = diag?.rootGaps.find((g) => !closed.includes(g));
  const root = confirmed ?? diag?.possible.find((g) => !closed.includes(g));
  return (
    <section className="sheet" aria-labelledby="h3r">
      <div className="wrap">
        <div className="sheet-head">
          <span className="sheet-no">{f("sheet", { n: 3 })}</span>
          <h1 id="h3r">{t("mapTitle")}</h1>
        </div>
        <div className="spread wide">
          <figure className="plate page-l">
            <div className="side-rule cap">
              <span>{t("sideTop")}</span>
            </div>
            <BridgeMap levels={levels} rootGaps={diag?.rootGaps} highlight={diag?.chains.flat()} onPick={(id) => nav(`/practice/${id}`)} />
            <div className="side-rule cap" style={{ marginTop: 8, marginBottom: 0 }}>
              <span>{t("sideBottom")}</span>
            </div>
            <figcaption className="cap">
              <b>{f("fig", { n: 3 })}</b> {t("fig3")}
            </figcaption>
            <Legend />
          </figure>
          <div className="page-r act">
            <ol className="rail">
              {root ? (
                <li className="step">
                  <span className="num done">1</span>
                  <div className="panel rootp">
                    <div className="root-head">
                      <svg style={{ width: 56, height: 56, flex: "none" }} aria-hidden="true">
                        <use href="#m-root" />
                      </svg>
                      <div>
                        <p className="cap">{confirmed ? t("rootGap") : t("possRoot")}</p>
                        <p className="step-title">
                          <span className="part" style={{ verticalAlign: 3 }}>{topicById(root).letter}</span> {name(root)} · {gradeLabel(topicById(root).grade, lang)}
                        </p>
                      </div>
                    </div>
                    <p>{confirmed ? f(topicById(root).prereqs.length ? "rootFoundText" : "rootBaseText", { l: topicById(root).letter }) : t("possText")}</p>
                  </div>
                </li>
              ) : null}
              <li className="step">
                <span className="num">{root ? 2 : 1}</span>
                <div className="panel">
                  <p className="step-title">{root ? t("fixFirst") : t("mapTitle")}</p>
                  <p>{t("mapText")}</p>
                  <div className="btns">
                    {root ? (
                      <Link to={`/practice/${root}`} className="btn btn-primary">{confirmed ? t("startFix") : t("startWith")}</Link>
                    ) : !diag ? (
                      <Link to="/diagnostic" className="btn btn-primary">{t("ctaDiag")}</Link>
                    ) : null}
                    <Link to="/plan" className="btn">{t("seePlan")}</Link>
                  </div>
                </div>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
