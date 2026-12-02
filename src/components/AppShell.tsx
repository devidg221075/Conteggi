"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState } from "react";
import { Sheet } from "./Sheet";

const SheetCtx = createContext<() => void>(() => {});
export const useSheetClose = () => useContext(SheetCtx);

const ITEMS = [
  { href: "/", label: "Home", d: "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/clienti", label: "Clienti", d: "M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM4 21a8 8 0 0 1 16 0" },
  { href: "/spese", label: "Spese", d: "M3 7h18v12H3zM3 11h18M7 15h3" },
  { href: "/previsione", label: "Previsione", d: "M4 19V9m6 10V5m6 14v-7m4 7H2" },
];

function Icon({ d }: { d: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export function AppShell({ children, quickHours }: { children: React.ReactNode; quickHours?: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const link = (it: (typeof ITEMS)[number], side: boolean) => {
    const active = it.href === "/" ? path === "/" : path.startsWith(it.href);
    return (
      <Link
        key={it.href}
        href={it.href}
        aria-current={active ? "page" : undefined}
        className={`flex min-h-12 items-center justify-center gap-3 rounded-xl text-[11px] font-semibold transition-colors ${side ? "flex-row justify-start px-3 text-sm" : "flex-1 flex-col gap-0.5"} ${active ? "text-accent" : "text-muted"}`}
      >
        <Icon d={it.d} />
        <span>{it.label}</span>
      </Link>
    );
  };

  return (
    <div className="min-h-dvh md:pl-56">
      <aside className="fixed inset-y-0 left-0 hidden w-56 flex-col gap-1 border-r border-line bg-surface p-4 md:flex">
        <p className="mb-4 px-3 text-xl font-bold tracking-tight">Gestionale</p>
        <nav aria-label="Laterale" className="flex flex-col gap-1">{ITEMS.map((i) => link(i, true))}</nav>
      </aside>

      <main className="mx-auto w-full max-w-3xl px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-[calc(1rem+env(safe-area-inset-top))] md:pb-24">{children}</main>

      <button
        aria-label="Registra ore"
        onClick={() => setOpen(true)}
        className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-brand text-3xl font-light shadow-lg shadow-magenta/30 active:scale-95 md:bottom-6 md:right-6"
      >
        <span aria-hidden>+</span>
      </button>

      <nav aria-label="Principale" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-surface/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {ITEMS.map((i) => link(i, false))}
      </nav>

      <Sheet open={open} onClose={close} title="Registra ore">
        <SheetCtx.Provider value={close}>{quickHours ?? <p className="text-muted">Presto disponibile.</p>}</SheetCtx.Provider>
      </Sheet>
    </div>
  );
}
