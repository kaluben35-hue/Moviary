import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

const KEY = "moviary:ratings";

function readAll(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}

function writeAll(map: Record<string, number>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(map));
  } catch {}
}

export function RatingWidget({ subjectId, title }: { subjectId: string; title: string }) {
  const [rating, setRating] = useState<number>(0);
  const [hover, setHover] = useState<number>(0);

  useEffect(() => {
    setRating(readAll()[subjectId] || 0);
  }, [subjectId]);

  const setStars = (n: number) => {
    const map = readAll();
    if (n === rating) {
      delete map[subjectId];
      setRating(0);
      toast("Rating cleared");
    } else {
      map[subjectId] = n;
      setRating(n);
      toast.success(`You rated ${title} ${n}/10`);
    }
    writeAll(map);
  };

  const display = hover || rating;

  return (
    <div className="rounded-2xl border border-border/60 bg-surface/60 p-4 backdrop-blur">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
        Your rating
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <div
          className="flex items-center gap-0.5"
          onMouseLeave={() => setHover(0)}
        >
          {Array.from({ length: 10 }).map((_, i) => {
            const n = i + 1;
            const filled = n <= display;
            return (
              <button
                key={n}
                type="button"
                onMouseEnter={() => setHover(n)}
                onClick={() => setStars(n)}
                aria-label={`Rate ${n} of 10`}
                className="p-0.5 transition-transform hover:scale-125"
              >
                <Star
                  className={`h-5 w-5 transition-colors ${
                    filled ? "fill-primary text-primary" : "text-muted-foreground/40"
                  }`}
                />
              </button>
            );
          })}
        </div>
        <span className="font-display text-2xl tracking-wider text-foreground">
          {rating ? `${rating}/10` : "—"}
        </span>
      </div>
    </div>
  );
}