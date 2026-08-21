import { Home, Compass, CirclePlus, Sparkles, User } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

export function getNavItems(username: string | null): NavItem[] {
  return [
    { label: "Home", href: "/home", icon: Home },
    { label: "Discover", href: "/discover", icon: Compass },
    { label: "Add", href: "/add", icon: CirclePlus },
    { label: "Activity", href: "/activity", icon: Sparkles },
    {
      label: "Profile",
      href: username ? `/profile/${username}` : "/login",
      icon: User,
    },
  ];
}
