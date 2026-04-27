import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PosterCard } from "@/components/PosterCard";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/actor/$id")({
  head: () => ({ meta: [{ title: "Actor — Moviary" }] }),
  component: ActorPage,
});

function ActorPage() {
  const { id } = Route.useParams();
  const detail = useQuery({ queryKey: ["staff", id], queryFn: () => api.staffDetail(id) });
  const works = useQuery({ queryKey: ["staff-works", id], queryFn: () => api.staffWorks(id) });

  if (detail.isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const staff = detail.data?.staff || detail.data;
  const items = works.data?.items || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
      <div className="flex flex-col items-start gap-6 md:flex-row">
        <div className="h-32 w-32 overflow-hidden rounded-full bg-surface-2 ring-2 ring-border md:h-40 md:w-40">
          {staff?.avatar?.url ? (
            <img src={staff.avatar.url} alt={staff?.name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-2xl text-muted-foreground">
              {staff?.name?.charAt(0)}
            </div>
          )}
        </div>
        <div>
          <h1 className="font-display text-4xl tracking-wide md:text-5xl">{staff?.name}</h1>
          {staff?.country && (
            <p className="mt-1 text-sm text-muted-foreground">{staff.country}</p>
          )}
          {staff?.description && (
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">{staff.description}</p>
          )}
        </div>
      </div>

      <h2 className="mt-10 mb-4 text-2xl font-bold">Filmography</h2>
      {works.isLoading ? (
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      ) : items.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {items.map((s) => (
            <PosterCard key={s.subjectId} subject={s} size="md" />
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground">No filmography available.</p>
      )}
    </div>
  );
}