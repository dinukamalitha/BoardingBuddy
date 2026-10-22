import { Building2, GraduationCap, LayoutDashboard, MessageSquareText, Search, ShieldCheck, UserRound, Users } from "lucide-react";
import type { Role } from "@/lib/api/types";

export interface NavItem {
  href: string;
  label: string;
  icon: typeof Search;
}

export const PUBLIC_NAV: NavItem[] = [
  { href: "/search", label: "Find rooms", icon: Search },
  { href: "/#landlords", label: "For landlords", icon: Building2 },
  { href: "/#universities", label: "Universities", icon: GraduationCap },
];

export function accountNav(role: Role | undefined): NavItem[] {
  switch (role) {
    case "ADMIN":
      return [
        { href: "/admin", label: "Moderation queue", icon: ShieldCheck },
        { href: "/admin/universities", label: "Universities", icon: GraduationCap },
        { href: "/admin/users", label: "Users", icon: Users },
        { href: "/account", label: "Account", icon: UserRound },
      ];
    case "LANDLORD":
      return [
        { href: "/landlord", label: "My listings", icon: LayoutDashboard },
        { href: "/account", label: "Account", icon: UserRound },
      ];
    case "STUDENT":
      return [
        { href: "/my-reviews", label: "My reviews", icon: MessageSquareText },
        { href: "/account", label: "Account", icon: UserRound },
      ];
    default:
      return [];
  }
}
