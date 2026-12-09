"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import {
  Calendar,
  DollarSign,
  LayoutDashboard,
  Package,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Início", icon: LayoutDashboard },
  { href: "/pacientes", label: "Pacientes", icon: Users },
  { href: "/agenda", label: "Agenda", icon: Calendar },
  { href: "/financeiro", label: "Financeiro", icon: DollarSign },
  { href: "/estoque", label: "Estoque", icon: Package },
] as const;

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="flex-1 px-3 py-4">
      {navItems.map(({ href, label, icon: Icon }) => {
        const active =
          pathname === href ||
          (href !== "/dashboard" && pathname.startsWith(href));

        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "mb-1 block rounded-xl text-sm transition",
              active
                ? "bg-teal-500 font-medium text-white shadow-sm"
                : "text-slate-600 hover:bg-teal-50 hover:text-teal-800"
            )}
          >
            <NavLinkBody icon={Icon} label={label} active={active} />
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 overflow-x-auto border-t border-slate-200 px-3">
      {navItems.map(({ href, label, icon: Icon }) => {
        const active =
          pathname === href ||
          (href !== "/dashboard" && pathname.startsWith(href));

        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "shrink-0 rounded-lg text-xs font-medium",
              active ? "bg-teal-500 text-white" : "text-slate-500 hover:bg-teal-50"
            )}
          >
            <NavLinkBody icon={Icon} label={label} active={active} compact />
          </Link>
        );
      })}
    </nav>
  );
}

function NavLinkBody({
  icon: Icon,
  label,
  active,
  compact,
}: {
  icon: LucideIcon;
  label: string;
  active: boolean;
  compact?: boolean;
}) {
  const { pending } = useLinkStatus();

  return (
    <span
      className={cn(
        "flex items-center",
        compact ? "gap-1.5 px-3 py-2" : "gap-3 px-3 py-2.5",
        pending && !active && "rounded-xl bg-teal-100 text-teal-900"
      )}
    >
      <Icon className={compact ? "h-3.5 w-3.5" : "h-4 w-4 shrink-0"} />
      {label}
    </span>
  );
}

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};
