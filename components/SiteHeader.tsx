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
    <Link href="/" className="flex items-center gap-2.5 rounded-sm">
      <Mark className="h-7 w-7" />
      <span className="font-display text-2xl leading-none font-semibold tracking-tight text-ink">LeadFlow</span>
    </Link>
  );
}

export function SiteHeaderFallback() {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center px-4 sm:px-6 lg:px-8">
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
    <header className="relative z-30 border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-4 sm:px-6 lg:px-8">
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
                    className={`relative block rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                      active ? "text-brand-strong" : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                    }`}
                  >
                    {item.label}
                    {active && <span aria-hidden className="absolute inset-x-3 -bottom-[13px] h-[3px] rounded-full bg-brand" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line text-ink md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Main" className="animate-rise absolute inset-x-0 top-16 border-b border-line bg-surface shadow-[0_12px_24px_-12px_rgba(21,33,43,0.25)] md:hidden">
          <ul className="px-4 py-3">
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-md px-2 py-3 text-base font-medium ${
                      active ? "bg-brand-tint text-brand-strong" : "text-ink"
                    }`}
                  >
                    <span
                      aria-hidden
                      className={`h-3 w-3 rounded-full border-2 ${active ? "border-brand bg-brand" : "border-line-strong bg-surface"}`}
                    />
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
