import { createFileRoute } from "@tanstack/react-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PosterCard } from "@/components/PosterCard";
import { Loader2 } from "lucide-react";
import { useState } from "react";

const GENRES = ["All", "Action", "Drama", "Comedy", "Romance", "Horror", "Thriller", "Animation", "Sci-Fi", "Fantasy", "Crime"];
const TYPES = [
  { label: "All", value: "" },
  { label: "Movies", value: "1" },
  { label: "Series", value: "2" },
];

export const Route = createFileRoute("/browse")({
  head: () => ({
    meta: [
      { title: "Browse — Moviary" },
      { name: "description", content: "Browse the full library by genre, year, and type." },
    ],
  }),
  component: BrowsePage,
});

function BrowsePage() {
  const [genre, setGenre] = useState<string>("All");
  const [type, setType] = useState<string>("");

  const q = useInfiniteQuery({
    queryKey: ["browse", genre, type],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      api.browse({
        page: pageParam as number,
        genre: genre === "All" ? undefined : genre,
        subjectType: type || undefined,
      }),
    getNextPageParam: (last) => (last.pager?.hasMore ? Number(last.pager.nextPage) : undefined),
  });

  const items = q.data?.pages.flatMap((p) => p.items) || [];

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 md:px-8 md:py-10">
      <h1 className="font-display text-4xl tracking-wide md:text-5xl">Browse</h1>

      <div className="mt-6 space-y-3">
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {TYPES.map((t) => (
            <Chip key={t.value} active={type === t.value} onClick={() => setType(t.value)}>
              {t.label}
            </Chip>
          ))}
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {GENRES.map((g) => (
            <Chip key={g} active={genre === g} onClick={() => setGenre(g)}>
              {g}
            </Chip>
          ))}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {items.map((s) => (
          <PosterCard key={s.subjectId + s.releaseDate} subject={s} size="md" />
        ))}
      </div>

      <div className="mt-8 flex justify-center">
        {q.isFetching && <Loader2 className="h-6 w-6 animate-spin text-primary" />}
        {!q.isFetching && q.hasNextPage && (
          <button
            onClick={() => q.fetchNextPage()}
            className="rounded-full border border-border bg-surface px-6 py-2.5 text-sm font-semibold transition hover:bg-surface-2"
          >
            Load more
          </button>
        )}
      </div>
    </div>
  );
}

function Chip({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex-shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition ${
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-surface text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}