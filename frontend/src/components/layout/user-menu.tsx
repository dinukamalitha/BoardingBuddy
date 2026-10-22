"use client";

import Link from "next/link";
import { signIn, signOut } from "next-auth/react";
import { LogOut } from "lucide-react";
import { useAuth } from "@/hooks/use-api";
import { primaryRole } from "@/lib/auth/roles";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { accountNav } from "./nav-config";

const ROLE_LABEL = { STUDENT: "Student", LANDLORD: "Landlord", ADMIN: "Admin" } as const;

export function initials(name?: string | null) {
  return (name ?? "?")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function UserMenu() {
  const { status, user, roles } = useAuth();
  const role = primaryRole(roles);

  if (status === "loading") return <Skeleton className="size-11 rounded-full" />;
  if (status !== "authenticated" || !user) {
    return (
      <Button variant="outline" onClick={() => signIn(undefined, { callbackUrl: window.location.href })}>
        Sign in
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full" aria-label={`Account menu for ${user.name}`}>
          <Avatar>
            <AvatarFallback>{initials(user.name)}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="flex flex-col">
          <span className="truncate">{user.name}</span>
          <span className="truncate text-xs font-normal text-muted-foreground">
            {role ? ROLE_LABEL[role] : ""} · {user.email}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {accountNav(role).map((item) => (
          <DropdownMenuItem key={item.href} asChild>
            <Link href={item.href}>
              <item.icon /> {item.label}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => signOut({ callbackUrl: "/" })}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
