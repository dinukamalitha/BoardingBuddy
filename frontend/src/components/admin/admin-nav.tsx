"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, History, ShieldAlert, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Flagged queue", icon: ShieldAlert },
  { href: "/admin/records", label: "Audit trail", icon: History },
  { href: "/admin/universities", label: "Universities", icon: GraduationCap },
  { href: "/admin/users", label: "Users", icon: Users },
];

export function AdminNav() {
  return (
    <Suspense fallback={<NavView pathname="" />}>
      <NavWithPath />
    </Suspense>
  );
}

function NavWithPath() {
  return <NavView pathname={usePathname()} />;
}

function NavView({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Admin" className="-mx-4 overflow-x-auto px-4">
      <ul className="flex gap-1 border-b">
        {ITEMS.map((item) => {
          const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px flex min-h-11 items-center gap-2 border-b-2 border-transparent px-3 text-sm font-medium whitespace-nowrap text-muted-foreground hover:text-foreground",
                  active && "border-primary text-foreground",
                )}
              >
                <item.icon className="size-4" strokeWidth={1.5} aria-hidden /> {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
