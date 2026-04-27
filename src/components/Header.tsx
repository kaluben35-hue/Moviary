import { Link, useNavigate } from "@tanstack/react-router";
import { Search, Film } from "lucide-react";
import { useState } from "react";

export function Header() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) navigate({ to: "/search", search: { q: q.trim() } });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/40 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-4 px-4 md:px-8">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-primary-glow shadow-glow">
            <Film className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-display text-2xl tracking-wider text-gradient-primary">
            MOVIARY
          </span>
        </Link>

        <nav className="ml-6 hidden items-center gap-5 text-sm font-medium md:flex">
          <Link to="/" activeOptions={{ exact: true }} className="text-muted-foreground hover:text-foreground transition" activeProps={{ className: "text-foreground" }}>
            Home
          </Link>
          <Link to="/browse" className="text-muted-foreground hover:text-foreground transition" activeProps={{ className: "text-foreground" }}>
            Browse
          </Link>
          <Link to="/live" className="text-muted-foreground hover:text-foreground transition" activeProps={{ className: "text-foreground" }}>
            Live
          </Link>
          <Link to="/downloads" className="text-muted-foreground hover:text-foreground transition" activeProps={{ className: "text-foreground" }}>
            Downloads
          </Link>
        </nav>

        <form onSubmit={submit} className="ml-auto flex flex-1 items-center md:max-w-sm">
          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search movies, shows, actors…"
              className="h-10 w-full rounded-full border border-border/60 bg-surface pl-9 pr-4 text-sm outline-none ring-primary/50 placeholder:text-muted-foreground focus:ring-2"
            />
          </div>
        </form>
      </div>
    </header>
  );
}