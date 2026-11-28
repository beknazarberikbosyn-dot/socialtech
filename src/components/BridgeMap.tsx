import { TOPICS, tr } from "../data/graph";
import { gradeLabel, useT } from "../i18n";
import { levelOf } from "../lib/mastery";
import { useStore } from "../lib/store";
import { PartTag, Stamp, Wires, type Edge, type PartState } from "./Fx";

type Props = {
  theta: Record<string, number>;
  rootGaps?: string[];
  highlight?: string[];
  onPick?: (topicId: string) => void;
};

/** The knowledge bridge: HTML part tags on a grid (ЕНТ topics at the top, foundations
 *  at the bottom) plus an SVG connector layer. 2 columns below 960px, 3 above. */
export function BridgeMap({ theta, rootGaps = [], highlight = [], onPick }: Props) {
  const { t, lang } = useT();
  const closed = useStore((s) => s.closedGaps);
  const hl = new Set(highlight);

  const stateOf = (id: string): PartState => {
    if (closed.includes(id) && levelOf(theta[id]) !== "gap") return "closed";
    if (rootGaps.includes(id) && !closed.includes(id)) return "root";
    return levelOf(theta[id]);
  };

  const edges: Edge[] = TOPICS.flatMap((tp) =>
    tp.prereqs.map((p) => {
      const lo = stateOf(p);
      const untested = theta[p] === undefined || theta[tp.id] === undefined;
      return {
        lo: p,
        hi: tp.id,
        broken: lo === "root" && (hl.size === 0 || hl.has(tp.id)),
        dim: untested && lo !== "root",
      };
    })
  );

  return (
    <div className="wired">
      <Wires edges={edges} />
      <div className="bridge cols3" role={onPick ? undefined : "list"} aria-label={t("mapTitle")}>
        {TOPICS.map((tp) => {
          const st = stateOf(tp.id);
          const word = t(st === "now" || st === "socket" || st === "held" ? "lvl_unknown" : (`lvl_${st}` as const));
          const sub = `${gradeLabel(tp.grade, lang)} · ${word}`;
          const cell = { ["--r2" as string]: tp.r2, ["--c2" as string]: tp.c2, ["--r3" as string]: tp.r3, ["--c3" as string]: tp.c3 };
          return [
            <PartTag
              key={tp.id}
              id={tp.id}
              state={st}
              sub={sub}
              style={cell}
              onPick={onPick ? () => onPick(tp.id) : undefined}
              label={onPick ? `${tp.letter} ${tr(tp.title, lang)}: ${word}` : undefined}
            />,
            st === "closed" ? (
              <div key={`${tp.id}-stamp`} className="stamp-slot" style={cell}>
                <Stamp press={false} />
              </div>
            ) : null,
          ];
        })}
      </div>
    </div>
  );
}

/** Five-state legend: mark + word, never colour alone. */
export function Legend() {
  const { t } = useT();
  return (
    <div className="legend">
      {(["root", "gap", "shaky", "solid", "unknown"] as const).map((st) => (
        <span key={st} className={`state ${st}`}>
          <svg className="mk" aria-hidden="true">
            <use href={`#m-${st}`} />
          </svg>
          <span>{t(`lvl_${st}`)}</span>
        </span>
      ))}
    </div>
  );
}
