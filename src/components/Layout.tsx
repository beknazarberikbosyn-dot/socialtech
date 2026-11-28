import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import type { Lang } from "../data/graph";
import { setLang, useT } from "../i18n";
import { flushOutbox, useStore } from "../lib/store";
import { installFx } from "../lib/fx";
import { Ornament } from "./Fx";

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => {
      setOnline(true);
      void flushOutbox();
    };
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    void flushOutbox();
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}

function SupportButton() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="support-fab" onClick={() => setOpen(true)} aria-label={t("supportBtn")}>
        <span className="fab-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.2 5.2 3 1.6-1.8 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z" fill="currentColor"/></svg>
        </span>
        <span className="fab-label">{t("supportBtn")}</span>
      </button>
      {open && (
        <div className="modal-back" onClick={() => setOpen(false)}>
          <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="modal-orn"><Ornament size={56} /></div>
            <h3>{t("supportBtn")}</h3>
            <p>{t("supportText")}</p>
            <div className="row">
              <a className="btn btn-primary" href="tel:111">{t("call")}</a>
              <button className="btn btn-ghost" onClick={() => setOpen(false)}>{t("close")}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function Layout() {
  const { t, lang } = useT();
  const online = useOnline();
  const location = useLocation();
  const navRef = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);

  useEffect(() => {
    const uninstall = installFx();
    return () => uninstall();
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  // Sliding highlight under the active nav link.
  useLayoutEffect(() => {
    const measure = () => {
      const nav = navRef.current;
      const on = nav?.querySelector<HTMLElement>("a.on");
      setPill(on && nav ? { x: on.offsetLeft, w: on.offsetWidth } : null);
    };
    measure();
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => window.removeEventListener("resize", measure);
  }, [location.pathname, lang]);
  const pending = useStore((s) => s.answers.filter((a) => !a.synced).length);
  const links = [
    ["/diagnostic", t("navDiag")],
    ["/map", t("navMap")],
    ["/plan", t("navPlan")],
    ["/me", t("navMe")],
    ["/teacher", t("navTeacher")],
  ] as const;

  return (
    <div className="app">
      <div className="bg-fx" aria-hidden="true">
        <span className="blob b1" />
        <span className="blob b2" />
        <span className="blob b3" />
        <span className="ornament-field" />
        <span className="cursor-glow" />
      </div>
      <header className="topbar">
        <NavLink to="/" className="brand" aria-label="Kópir">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width={30} height={30} />
          <span>Kópir</span>
        </NavLink>
        <nav className="nav" ref={navRef}>
          {pill && <span className="nav-pill" style={{ transform: `translateX(${pill.x}px)`, width: pill.w }} />}
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} className={({ isActive }) => (isActive ? "on" : "")}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="topbar-right">
          <span className={`net ${online ? "net-on" : "net-off"}`} title={pending ? `${pending} ${t("pending")}` : undefined}>
            <i /> {online ? t("online") : t("offline")}
            {pending > 0 && <b className="pending">{pending}</b>}
          </span>
          <div className="lang" role="group" aria-label="Language" style={{ ["--li" as string]: ["kk", "ru", "en"].indexOf(lang) }}>
            <span className="lang-pill" />
            {(["kk", "ru", "en"] as Lang[]).map((l) => (
              <button key={l} className={l === lang ? "on" : ""} onClick={() => setLang(l)}>
                {l === "kk" ? "ҚАЗ" : l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </header>
      <main className="main page" key={location.pathname}>
        <Outlet />
      </main>
      <footer className="footer">
        <Ornament size={28} />
        <span>{t("footer")}</span>
      </footer>
      <SupportButton />
    </div>
  );
}
