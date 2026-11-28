import { TOPICS, topicById, tr } from "../data/graph";
import { useT } from "../i18n";
import { levelOf, masteryPct } from "../lib/mastery";

type Props = {
  theta: Record<string, number>;
  rootGaps?: string[];
  highlight?: string[];
  onPick?: (topicId: string) => void;
};

const COL_W = 210;
const ROW_H = 78;
const NODE_W = 182;
const NODE_H = 46;
const PAD = 16;

export function BridgeMap({ theta, rootGaps = [], highlight = [], onPick }: Props) {
  const { t, lang } = useT();
  const pos = (id: string) => {
    const tp = topicById(id);
    return { x: PAD + tp.col * COL_W, y: PAD + tp.row * ROW_H };
  };
  const width = PAD * 2 + 4 * COL_W + NODE_W;
  const height = PAD * 2 + 5 * ROW_H + NODE_H;
  const hl = new Set(highlight);

  return (
    <div className="bridge-scroll">
      <svg className="bridge" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={t("mapTitle")}>
        <g className="edges">
          {TOPICS.flatMap((tp) =>
            tp.prereqs.map((p) => {
              const a = pos(p);
              const b = pos(tp.id);
              const x1 = a.x + NODE_W;
              const y1 = a.y + NODE_H / 2;
              const x2 = b.x;
              const y2 = b.y + NODE_H / 2;
              const mid = (x1 + x2) / 2;
              const active = hl.has(p) && hl.has(tp.id);
              return (
                <path
                  key={`${p}-${tp.id}`}
                  d={`M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2}`}
                  className={active ? "edge edge-active" : "edge"}
                />
              );
            })
          )}
        </g>
        {TOPICS.map((tp) => {
          const { x, y } = pos(tp.id);
          const lvl = levelOf(theta[tp.id]);
          const isRoot = rootGaps.includes(tp.id);
          const m = theta[tp.id] === undefined ? null : masteryPct(theta[tp.id]);
          return (
            <g
              key={tp.id}
              className={`node node-${lvl} ${isRoot ? "node-root" : ""} ${hl.has(tp.id) ? "node-hl" : ""} ${onPick ? "clickable" : ""}`}
              transform={`translate(${x},${y})`}
              onClick={() => onPick?.(tp.id)}
              tabIndex={onPick ? 0 : -1}
              role={onPick ? "button" : undefined}
              aria-label={`${tr(tp.title, lang)}: ${t(`lvl_${lvl}` as const)}`}
              onKeyDown={(e) => {
                if (e.key === "Enter") onPick?.(tp.id);
              }}
            >
              <rect width={NODE_W} height={NODE_H} rx={12} />
              <text x={12} y={19} className="node-title">
                {tr(tp.title, lang).length > 23 ? tr(tp.title, lang).slice(0, 22) + "…" : tr(tp.title, lang)}
              </text>
              <text x={12} y={36} className="node-sub">
                {tp.kind === "reading" ? "📖 " : ""}
                {tp.grade} кл · {m === null ? t("lvl_unknown") : `${m}%`}
              </text>
              {isRoot && (
                <g transform={`translate(${NODE_W - 50}, -10)`}>
                  <rect width={56} height={20} rx={10} className="root-pill" />
                  <text x={28} y={14} textAnchor="middle" className="root-pill-text">
                    {t("rootMark")}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
      <div className="legend">
        {(["gap", "shaky", "solid", "unknown"] as const).map((l) => (
          <span key={l} className={`legend-item lg-${l}`}>
            <i /> {t(`lvl_${l}`)}
          </span>
        ))}
      </div>
    </div>
  );
}
