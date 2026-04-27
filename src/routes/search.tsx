import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PosterCard } from "@/components/PosterCard";
import { useEffect, useState } from "react";
import { Loader2, SearchIcon } from "lucide-react";
import { z } from "zod";

const searchSchema = z.object({ q: z.string().optional() });

export const Route = createFileRoute("/search")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Search — Moviary" },
      { name: "description", content: "Search movies, shows, and actors across multiple sources." },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [input, setInput] = useState(q || "");

  useEffect(() => setInput(q || ""), [q]);

  const results = useQuery({
    queryKey: ["search", q],
    queryFn: () => api.search(q!),
    enabled: !!q && q.length >= 2,
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({ search: { q: input.trim() || undefined } });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-10">
      <h1 className="font-display text-4xl tracking-wide md:text-5xl">Search</h1>
      <form onSubmit={submit} className="mt-4 flex gap-2">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <input
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search movies, shows, actors…"
            className="h-12 w-full rounded-full border border-border/60 bg-surface pl-12 pr-4 text-base outline-none ring-primary/50 focus:ring-2"
          />
        </div>
        <button className="rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-90">
          Go
        </button>
      </form>

      <div className="mt-8">
        {!q && (
          <p className="text-muted-foreground">Type a movie, show, or actor name to start searching.</p>
        )}
        {q && results.isLoading && (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}
        {q && results.isError && (
          <p className="text-sm text-destructive">Search failed. Try again.</p>
        )}
        {results.data && (
          <>
            <p className="mb-4 text-sm text-muted-foreground">
              {results.data.pager?.totalCount ?? results.data.items.length} results for "{q}"
            </p>
            {results.data.items.length === 0 ? (
              <p>No matches found.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {results.data.items.map((s) => (
                  <PosterCard key={s.subjectId} subject={s} size="md" />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}