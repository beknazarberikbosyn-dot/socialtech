import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import type { Lang } from "../data/graph";
import { setLang, useT } from "../i18n";
import { flushOutbox, useStore } from "../lib/store";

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
      <button className="support-fab" onClick={() => setOpen(true)}>
        <span aria-hidden="true">💬</span> {t("supportBtn")}
      </button>
      {open && (
        <div className="modal-back" onClick={() => setOpen(false)}>
          <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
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
      <header className="topbar">
        <NavLink to="/" className="brand" aria-label="Kópir">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width={30} height={30} />
          <span>Kópir</span>
        </NavLink>
        <nav className="nav">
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
          <div className="lang" role="group" aria-label="Language">
            {(["kk", "ru", "en"] as Lang[]).map((l) => (
              <button key={l} className={l === lang ? "on" : ""} onClick={() => setLang(l)}>
                {l === "kk" ? "ҚАЗ" : l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </header>
      <main className="main">
        <Outlet />
      </main>
      <footer className="footer">{t("footer")}</footer>
      <SupportButton />
    </div>
  );
}
