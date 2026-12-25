import { Link } from "react-router-dom";
import { useT, type Key } from "../i18n";
import { useStore } from "../lib/store";
import { Pict, type PictName } from "../components/Fx";

const HIGHLIGHT = { ru: "корень", kk: "түбірін", en: "root" } as const;

/** Рис. 1 — the assembly that does not click: part A sits over an empty socket; her hand brings part B.
 *  Inline port of final/svg/hero-assembly.svg; its <text> nodes take i18n strings. */
function HeroAssembly() {
  const { t } = useT();
  return (
    <svg viewBox="0 0 460 330" role="img" aria-labelledby="fig1t">
      <title id="fig1t">{t("fig1alt")}</title>
      <g aria-hidden="true">
        <circle cx="332" cy="154" r="117" fill="var(--yellow)" />
        <path d="M211 265V137a121 121 0 0 1 242 0v128" fill="none" stroke="var(--ink)" strokeDasharray="4 5" />
        <path d="M299 49l6 14 14 6-14 6-6 14-6-14-14-6 14-6Z" fill="var(--card)" stroke="var(--ink)" strokeWidth="2" />
        <path d="M24 307H439M24 314H439" stroke="var(--ink)" />
      </g>
      <g fontFamily="M PLUS 1p, sans-serif" fontWeight="700">
        <g transform="translate(22 30)">
          <path d="M0 0 H196 L208 12 V58 H0 Z" fill="var(--card)" stroke="var(--ink)" strokeWidth="2" />
          <circle cx="22" cy="29" r="12" fill="var(--ink)" />
          <text x="22" y="34" textAnchor="middle" fontSize="14" fill="var(--paper)">A</text>
          <text x="42" y="25" fontSize="15" fill="var(--ink)">{t("h_a1")}</text>
          <text x="42" y="44" fontSize="15" fill="var(--ink)">{t("h_a2")}</text>
        </g>
        <path d="M80 88 C79 104 81 116 80 130" fill="none" stroke="var(--blue)" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M74 98 L80 88 L86 98" fill="none" stroke="var(--blue)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <g transform="translate(22 130)">
          <path d="M0 0 H190 L200 10 V40 H0 Z" fill="var(--card)" stroke="var(--ink)" strokeWidth="2" />
          <use href="#m-gap" x="6" y="8" width="24" height="24" />
          <text x="36" y="26" fontSize="14" fill="var(--ink)">{t("h_c")}</text>
        </g>
        <path d="M80 170 C80 180 79 186 80 194" fill="none" stroke="var(--blue)" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M80 232 C80 238 81 244 80 252" fill="none" stroke="var(--blue)" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M70 200 L80 207 L74 210 L86 218 L82 211 L90 213" fill="none" stroke="var(--verm)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <g transform="translate(22 252)">
          <path d="M0 0 H104 L114 10 V48 H0 Z" fill="none" stroke="var(--ink-2)" strokeWidth="2" strokeDasharray="6 5" />
          <circle cx="22" cy="24" r="12" fill="none" stroke="var(--ink-2)" strokeWidth="2" strokeDasharray="3 3" />
          <text x="22" y="29" textAnchor="middle" fontSize="14" fill="var(--ink-2)">B</text>
          <text x="42" y="29" fontSize="14" fill="var(--ink-2)">{t("empty")}</text>
        </g>
        <path d="M150 300 C146 306 142 308 136 308" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
        <path d="M143 302 L135 308 L144 313" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <g fill="none" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" transform="translate(40 0)">
          <path d="M302.5 186.5 C318 176 352 176 372 186 C392 196 402 224 406 262 L408 330 H290 L292 262 C294 228 296 200 302.5 186.5 Z" fill="var(--blue)" stroke="none" transform="translate(2 2)" />
          <path d="M300 184 C316 174 350 174 370 184 C390 194 400 222 404 260 L406 330" />
          <path d="M300 184 C294 200 292 228 290 262 L288 330" />
          <path d="M322 180 L336 204 L350 180" fill="var(--card)" />
          <path d="M326 162 C326 170 326 174 324 180 M346 162 C346 170 346 174 348 180" />
          <path d="M336 92 C356 92 368 108 367 128 C366 148 354 164 336 164 C318 164 306 148 305 128 C304 108 316 92 336 92 Z" fill="#FFFFFF" />
          <path d="M304 132 C300 106 314 86 337 86 C360 86 374 104 370 134 C370 146 368 156 366 160 C362 140 360 124 352 112 C340 120 322 120 312 116 C308 128 307 146 306 160 C304 152 303 142 304 132 Z" fill="#1C2230" />
          <circle cx="324" cy="136" r="1.6" fill="#1C2230" />
          <circle cx="348" cy="136" r="1.6" fill="#1C2230" />
          <path d="M330 151 C334 153 338 153 342 151" stroke="#1C2230" />
        </g>
        <path d="M341 190 C333 214 330 240 334 266 C336 276 346 278 352 270 L356 262 C350 250 348 236 350 214" fill="var(--blue)" stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M334 262 C328 258 324 256 321 252 L318 228 C326 232 334 240 340 250" fill="var(--blue)" stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" />
        <g transform="translate(140 236) rotate(-7)">
          <path d="M1.5 1.5 H126 L136 11.5 V49.5 H1.5 Z" fill="var(--yellow)" />
          <path d="M0 0 H124 L134 10 V48 H0 Z" fill="none" stroke="#1C2230" strokeWidth="2" />
          <circle cx="22" cy="24" r="12" fill="#1C2230" />
          <text x="22" y="29" textAnchor="middle" fontSize="14" fill="#FFFFFF">B</text>
          <text x="42" y="22" fontSize="15" fill="#1C2230">{t("h_b")}</text>
          <text x="42" y="40" fontSize="13" fontWeight="400" fill="#1C2230">{t("h_g6")}</text>
          <use href="#p-hold" x="120" y="-6" width="64" height="64" />
        </g>
        <g stroke="var(--ink)" strokeWidth="1.2" transform="translate(40 0)">
          <circle cx="404" cy="16" r="5" fill="none" />
          <path d="M396 16 H412 M404 8 V24" />
        </g>
      </g>
    </svg>
  );
}

function Title() {
  const { t, lang } = useT();
  const title = t("heroTitle");
  const hl = HIGHLIGHT[lang];
  const i = title.indexOf(hl);
  if (i < 0) return <h1 id="h1">{title}</h1>;
  return (
    <h1 id="h1">
      {title.slice(0, i)}
      <em>{hl}</em>
      {title.slice(i + hl.length)}
    </h1>
  );
}

export function Landing() {
  const { t, f } = useT();
  const hasProfile = useStore((s) => !!s.profile);
  const startTo = hasProfile ? "/diagnostic" : "/start";
  const how: [PictName, Key, Key][] = [
    ["pencil", "how1t", "how1"],
    ["cal", "how2t", "how2"],
    ["point", "how3t", "how3"],
    ["sheet", "how4t", "how4"],
  ];

  return (
    <>
      <section className="sheet hero" aria-labelledby="h1">
        <div className="wrap">
          <div className="spread">
            <figure className="plate page-l">
              <HeroAssembly />
              <figcaption className="cap">
                <b>{f("fig", { n: 1 })}</b> {t("fig1")}
              </figcaption>
            </figure>
            <div className="page-r act">
              <Title />
              <p className="lead">{t("heroText")}</p>
              <div className="btns">
                <Link viewTransition to={startTo} className="btn btn-primary">
                  {t("ctaDiag")} <span aria-hidden="true">→</span>
                </Link>
                <Link viewTransition to={hasProfile ? "/plan" : "/start"} className="btn">
                  {t("ctaStart")}
                </Link>
              </div>
              <p className="trust cap">
                {t("heroTrust")} · {t("finalShort")} · <Link viewTransition to="/teacher">{t("ctaTeacher")}</Link>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="sheet how" aria-labelledby="hhow">
        <div className="wrap">
          <div className="sheet-head">
            <span className="sheet-no">{f("sheet", { n: 1 })}</span>
            <h2 id="hhow">{t("howTitle")}</h2>
          </div>
          <div className="spread">
            <div className="page-l">
              <ol className="rail">
                {how.map(([pict, a, b], i) => (
                  <li key={a} className="step">
                    <span className="num">{i + 1}</span>
                    <div className="panel">
                      <Pict name={pict} className="pict" />
                      <p className="step-title">{t(a)}</p>
                      <p>{t(b)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="page-r">
              <div className="panel flat">
                <Pict name="plug" style={{ width: 56, height: 56, color: "var(--ink)" }} />
                <h3>{t("offlineTitle")}</h3>
                <p>{t("offlineText")}</p>
                <p className="cap">{t("noPhoto")}</p>
              </div>
              <div className="btns" style={{ marginTop: 20 }}>
                <Link viewTransition to={startTo} className="btn btn-primary">
                  {t("ctaDiag")} <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
