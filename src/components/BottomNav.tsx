import { Link } from "@tanstack/react-router";
import { Home, Compass, Tv, Download, Search } from "lucide-react";

const items = [
  { to: "/" as const, label: "Home", icon: Home, exact: true },
  { to: "/browse" as const, label: "Browse", icon: Compass },
  { to: "/search" as const, label: "Search", icon: Search },
  { to: "/live" as const, label: "Live", icon: Tv },
  { to: "/downloads" as const, label: "Downloads", icon: Download },
];

export function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/90 backdrop-blur-xl md:hidden">
      <ul className="mx-auto flex max-w-md items-center justify-around px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2">
        {items.map(({ to, label, icon: Icon, exact }) => (
          <li key={to}>
            <Link
              to={to}
              activeOptions={exact ? { exact: true } : undefined}
              className="flex w-16 flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[10px] font-medium text-muted-foreground transition"
              activeProps={{ className: "text-primary" }}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}