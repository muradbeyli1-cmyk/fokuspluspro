import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "./Logo";
import { LogoutButton } from "./ui-client";

export function AppShell({ role, name, center, children }: { role: "specialist" | "parent"; name: string; center?: string | null; children: ReactNode }) {
  const nav =
    role === "specialist"
      ? [{ href: "/specialist", label: "Panel" }, { href: "/specialist/clients/new", label: "+ Yeni klient" }]
      : [{ href: "/parent", label: "Mənim uşaqlarım" }];
  return (
    <div className="min-h-screen">
      <header className="no-print sticky top-0 z-30 border-b border-white/60 bg-white/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href={role === "specialist" ? "/specialist" : "/parent"}><Brand size={38} sub={role === "specialist" ? "Mütəxəssis paneli" : "Valideyn paneli"} /></Link>
          <nav className="flex items-center gap-1.5">
            {nav.map((n) => <Link key={n.href} href={n.href} className="rounded-full px-4 py-2 text-sm font-bold text-ink-soft transition hover:bg-primary-soft hover:text-primary-dark">{n.label}</Link>)}
          </nav>
          <div className="flex items-center gap-3">
            <div className="hidden text-right leading-tight sm:block">
              <div className="text-sm font-extrabold">{name}</div>
              {center && <div className="text-xs text-ink-soft">{center}</div>}
            </div>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-7">{children}</main>
    </div>
  );
}
