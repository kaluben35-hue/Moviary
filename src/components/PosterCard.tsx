import { Link } from "@tanstack/react-router";
import type { Subject } from "@/lib/api";
import { Star } from "lucide-react";

export function PosterCard({ subject, size = "md" }: { subject: Subject; size?: "sm" | "md" | "lg" }) {
  const sizes = {
    sm: "w-28 sm:w-32",
    md: "w-36 sm:w-40 md:w-44",
    lg: "w-44 sm:w-52 md:w-56",
  };
  const cover = subject.cover?.url;
  const hue = subject.cover?.avgHueDark || "#1a1a22";
  return (
    <Link
      to="/movie/$id"
      params={{ id: subject.subjectId }}
      className={`group block flex-shrink-0 ${sizes[size]} transition-transform duration-300 hover:-translate-y-1`}
    >
      <div
        className="relative aspect-[2/3] overflow-hidden rounded-xl shadow-card ring-1 ring-border/50 group-hover:ring-primary/60 transition"
        style={{ backgroundColor: hue }}
      >
        {cover ? (
          <img
            src={cover}
            alt={subject.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center p-4 text-center text-xs text-muted-foreground">
            {subject.title}
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-card-fade opacity-90" />
        {subject.imdbRatingValue && (
          <div className="absolute left-2 top-2 flex items-center gap-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
            <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
            {subject.imdbRatingValue}
          </div>
        )}
        {subject.subjectType === 2 && (
          <div className="absolute right-2 top-2 rounded-md bg-primary/90 px-1.5 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">
            Series
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 p-2">
          <p className="line-clamp-2 text-xs font-semibold text-white drop-shadow">
            {subject.title}
          </p>
          <p className="mt-0.5 text-[10px] text-white/70">
            {subject.releaseDate?.slice(0, 4)}
            {subject.genre ? ` · ${subject.genre.split(",")[0]}` : ""}
          </p>
        </div>
      </div>
    </Link>
  );
}