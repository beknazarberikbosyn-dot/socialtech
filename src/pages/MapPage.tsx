import { useNavigate } from "react-router-dom";
import { useT } from "../i18n";
import { useStore } from "../lib/store";
import { BridgeMap } from "../components/BridgeMap";

export function MapPage() {
  const { t } = useT();
  const nav = useNavigate();
  const theta = useStore((s) => s.theta);
  const diag = useStore((s) => s.diagnostic);
  return (
    <div className="stack">
      <h1>{t("mapTitle")}</h1>
      <p className="lead">{t("mapText")}</p>
      <div className="card card-flush">
        <BridgeMap theta={theta} rootGaps={diag?.rootGaps} highlight={diag?.chains.flat()} onPick={(id) => nav(`/practice/${id}`)} />
      </div>
    </div>
  );
}
