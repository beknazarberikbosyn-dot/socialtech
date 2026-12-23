import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import type { Lang } from "../data/graph";
import { setLang, useT } from "../i18n";
import { useStore } from "../lib/store";
import { flushOutbox } from "../lib/sync";
import { Logo, Pict, SpriteDefs } from "./Fx";

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => {
      setOnline(true);
      void flushOutbox();
    };
    const off = () => setOnline(false);
    const seen = () => document.visibilityState === "visible" && void flushOutbox();
    const timer = setInterval(seen, 30_000);
    document.addEventListener("visibilitychange", seen);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    void flushOutbox();
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", seen);
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}

/** Support sheet: the 111 line, as a plain panel (no blur, no scale-in). */
export function SupportPanel({ onClose }: { onClose?: () => void }) {
  const { t } = useT();
  return (
    <div className="panel">
      <div className="line111">
        <Pict name="phone" />
        <span className="no">111</span>
      </div>
      <p>{t("supportText")}</p>
      <div className="btns">
        <a className="btn btn-primary" href="tel:111">{t("call")}</a>
        {onClose && (
          <button type="button" className="btn" onClick={onClose}>
            {t("close")}
          </button>
        )}
      </div>
      <p className="cap">{t("supportNote")}</p>
    </div>
  );
}

function SupportButton() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);
  return (
    <>
      <button type="button" className="support-link" onClick={() => setOpen(true)}>
        <Pict name="phone" />
        {t("supportBtn")}
      </button>
      {open && (
        <div className="modal-back" onClick={() => setOpen(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-label={t("supportBtn")} onClick={(e) => e.stopPropagation()}>
            <SupportPanel onClose={() => setOpen(false)} />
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

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  // Without a class there is nowhere to send answers, so nothing is "waiting".
  const inClass = useStore((s) => !!s.membership);
  const pending = useStore((s) => (s.membership ? s.answers.filter((a) => !a.synced && !a.rejected).length : 0));
  useEffect(() => {
    if (!pending || !online) return;
    const timer = setTimeout(() => void flushOutbox(), 1200);
    return () => clearTimeout(timer);
  }, [pending, online]);
  const links = [
    ["/diagnostic", t("navDiag")],
    ["/map", t("navMap")],
    ["/plan", t("navPlan")],
    ["/me", t("navMe")],
    ["/teacher", t("navTeacher")],
  ] as const;

  return (
    <div className="app">
      <SpriteDefs />
      <header className="top">
        <div className="wrap">
          <NavLink viewTransition to="/" className="mark" aria-label="Kópir">
            <Logo />
            Kópir
          </NavLink>
          <span className={`net ${online ? "on" : "off"}`} role="status">
            <Pict name="plug" />
            <span>
              <b>{online ? t("online") : t("offline")}</b>
              {pending > 0 && (
                <>
                  {" "}· {pending} {t("pending")}
                </>
              )}
              {inClass && pending === 0 && <> · {t("allSent")}</>}
            </span>
          </span>
          <div className="lang" role="group" aria-label={t("langLabel")}>
            {(["kk", "ru", "en"] as Lang[]).map((l) => (
              <button key={l} type="button" lang={l} aria-pressed={l === lang} onClick={() => setLang(l)}>
                {l === "kk" ? "ҚАЗ" : l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <nav className="wrap" aria-label={t("navLabel")}>
          <ol className="contents">
            {links.map(([to, label], i) => (
              <li key={to}>
                <NavLink viewTransition to={to}>
                  <span>{i + 1}</span>
                  {label}
                </NavLink>
              </li>
            ))}
            <li>
              <SupportButton />
            </li>
          </ol>
        </nav>
      </header>
      <main key={location.pathname}>
        <Outlet />
      </main>
      <footer className="wrap foot cap">
        <span>{t("footer")}</span>
        <svg viewBox="0 0 14 14" aria-hidden="true">
          <circle cx="7" cy="7" r="4.5" fill="none" stroke="var(--ink)" strokeWidth="1" />
          <path d="M0 7 H14 M7 0 V14" stroke="var(--ink)" strokeWidth="1" />
        </svg>
      </footer>
    </div>
  );
}
