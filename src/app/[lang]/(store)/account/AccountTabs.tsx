"use client";

import { useEffect, useState, type ReactNode } from "react";

export type AccountTab = { id: string; label: string; count?: number; content: ReactNode };

/** Orders / Addresses / Profile. A side menu on desktop, a tab bar on phones. The open tab is kept in the URL hash. */
export function AccountTabs({ tabs, label }: { tabs: AccountTab[]; label: string }) {
  const [open, setOpen] = useState(tabs[0].id);

  useEffect(() => {
    const fromHash = () => {
      const id = location.hash.slice(1);
      if (tabs.some((t) => t.id === id)) setOpen(id);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [tabs]);

  function pick(id: string) {
    setOpen(id);
    history.replaceState(null, "", `#${id}`);
  }

  function keys(e: React.KeyboardEvent<HTMLDivElement>) {
    const i = tabs.findIndex((t) => t.id === open);
    const go = (n: number) => {
      e.preventDefault();
      const next = tabs[(n + tabs.length) % tabs.length].id;
      pick(next);
      document.getElementById(`tab-${next}`)?.focus();
    };
    if (e.key === "ArrowRight" || e.key === "ArrowDown") go(i + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") go(i - 1);
  }

  return (
    <div className="acct-layout">
      <div className="acct-tabs" role="tablist" aria-label={label} onKeyDown={keys}>
        {tabs.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={open === t.id}
            aria-controls={`panel-${t.id}`}
            tabIndex={open === t.id ? 0 : -1}
            onClick={() => pick(t.id)}
          >
            {t.label}
            {t.count !== undefined && <span className="acct-tab-n">{t.count}</span>}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <section key={t.id} id={`panel-${t.id}`} role="tabpanel" aria-labelledby={`tab-${t.id}`} hidden={open !== t.id} className="acct-card">
          {t.content}
        </section>
      ))}
    </div>
  );
}
