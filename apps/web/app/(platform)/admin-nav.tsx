"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Visão", icon: "overview" },
  { href: "/admin/orgs", label: "Clientes", icon: "orgs" },
  { href: "/admin/plans", label: "Planos", icon: "plans" },
  { href: "/admin/settings", label: "Configurações", icon: "settings" },
] as const;

function current(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavIcon({ name }: { name: (typeof ITEMS)[number]["icon"] | "app" }) {
  const common = {
    viewBox: "0 0 16 16",
    "aria-hidden": true,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  if (name === "overview") {
    return (
      <svg {...common}>
        <rect x="2" y="2" width="5" height="5" rx="1.2" />
        <rect x="9" y="2" width="5" height="5" rx="1.2" />
        <rect x="2" y="9" width="5" height="5" rx="1.2" />
        <rect x="9" y="9" width="5" height="5" rx="1.2" />
      </svg>
    );
  }
  if (name === "orgs") {
    return (
      <svg {...common}>
        <rect x="2" y="3" width="7.2" height="10" rx="1.2" />
        <path d="M9.2 6.2H13a1 1 0 0 1 1 1V13H9.2" />
      </svg>
    );
  }
  if (name === "settings") {
    return (
      <svg {...common}>
        <path d="M2.5 4.5h11" />
        <path d="M2.5 11.5h11" />
        <circle cx="6" cy="4.5" r="1.55" />
        <circle cx="10.5" cy="11.5" r="1.55" />
      </svg>
    );
  }
  if (name === "plans") {
    return (
      <svg {...common}>
        <rect x="2" y="2.5" width="12" height="11" rx="1.4" />
        <path d="M2 6.5h12" />
        <path d="M5.5 10h5" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M4 12 12 4" />
      <path d="M6.6 4H12v5.4" />
    </svg>
  );
}

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="admin-nav" aria-label="Administração">
      {ITEMS.map((item) => (
        <Link key={item.href} href={item.href} aria-current={current(pathname, item.href) ? "page" : undefined}>
          <NavIcon name={item.icon} />
          {item.label}
        </Link>
      ))}
      <Link href="/app" className="admin-nav-exit">
        <NavIcon name="app" />
        App
      </Link>
    </nav>
  );
}
