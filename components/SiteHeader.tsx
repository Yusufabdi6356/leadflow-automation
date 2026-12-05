"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Mark } from "./Mark";

const NAV = [
  { href: "/", label: "Lead form" },
  { href: "/executions", label: "Executions" },
  { href: "/sheet", label: "Sheet" },
  { href: "/notifications", label: "Notifications" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function Brand() {
  return (
    <Link href="/" className="flex min-h-11 items-center gap-2.5 rounded-lg">
      <Mark className="h-[34px] w-[34px]" />
      <span className="text-xl leading-none font-bold tracking-[-0.02em] text-white">LeadFlow</span>
    </Link>
  );
}

export function SiteHeaderFallback() {
  return (
    <header className="on-dark bg-ink">
      <div className="mx-auto flex h-[72px] max-w-[1280px] items-center px-4 sm:px-6 lg:px-7">
        <Brand />
      </div>
    </header>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);

  // Close the mobile menu after a navigation.
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="on-dark relative z-30 bg-ink text-white">
      <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-7">
        <Brand />
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex min-h-11 items-center rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                      active ? "bg-yellow text-ink" : "text-white hover:bg-white/15"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border-2 border-white text-white md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={20} strokeWidth={2.6} aria-hidden /> : <Menu size={20} strokeWidth={2.6} aria-hidden />}
        </button>
      </div>
      {open && (
        <nav
          id="mobile-nav"
          aria-label="Main"
          className="animate-rise absolute inset-x-0 top-[72px] border-t-2 border-white/20 bg-ink shadow-[0_6px_0_var(--ink)] md:hidden"
        >
          <ul className="grid gap-2 px-4 pt-3 pb-5">
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-12 items-center rounded-[10px] border-2 px-4 text-base font-semibold ${
                      active ? "border-yellow bg-yellow text-ink" : "border-white/40 text-white hover:border-white"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}
