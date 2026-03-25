import { Link, useLocation } from "wouter";
import { FileText, Receipt, CheckSquare, Moon, Sun } from "lucide-react";
import { useState, useEffect } from "react";
import PerplexityAttribution from "@/components/PerplexityAttribution";

const NAV = [
  { href: "/contracts", label: "Договоры", icon: FileText },
  { href: "/invoices", label: "Счета", icon: Receipt },
  { href: "/tasks", label: "Задачи", icon: CheckSquare },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [dark, setDark] = useState(() =>
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className="w-56 flex-shrink-0 flex flex-col border-r border-border bg-sidebar">
        {/* Logo */}
        <div className="px-5 py-5 border-b border-border">
          <div className="flex items-center gap-2.5">
            <svg
              aria-label="ContractTrack logo"
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect width="28" height="28" rx="6" className="fill-primary" />
              <rect x="7" y="8" width="14" height="2" rx="1" fill="white" />
              <rect x="7" y="13" width="10" height="2" rx="1" fill="white" opacity="0.7" />
              <rect x="7" y="18" width="7" height="2" rx="1" fill="white" opacity="0.5" />
              <circle cx="21" cy="19" r="4" className="fill-primary" />
              <path d="M19.5 19l1 1 2-2" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div>
              <p className="text-sm font-semibold text-sidebar-foreground leading-tight">ContractTrack</p>
              <p className="text-xs text-muted-foreground leading-tight">Администрирование</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = location === href || (location === "/" && href === "/contracts");
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
                data-testid={`nav-${href.slice(1)}`}
              >
                <Icon size={16} />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Bottom */}
        <div className="px-3 py-4 border-t border-border flex items-center justify-between">
          <span className="text-xs text-muted-foreground">v1.0</span>
          <button
            onClick={() => setDark(!dark)}
            className="p-2 rounded-md hover:bg-sidebar-accent text-muted-foreground hover:text-sidebar-foreground transition-colors"
            aria-label="Переключить тему"
            data-testid="toggle-theme"
          >
            {dark ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto overscroll-contain">
        {children}
        <PerplexityAttribution />
      </main>
    </div>
  );
}
