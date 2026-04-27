import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api, type Subject, type BannerItem } from "@/lib/api";
import { Rail } from "@/components/Rail";
import { Play, Info, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Moviary — Trending movies, hot series & live sports" },
      { name: "description", content: "Discover trending movies and hot series, stream in HD, and download for offline. Live sports inside." },
      { property: "og:title", content: "Moviary — Stream what you love" },
      { property: "og:description", content: "Trending titles, HD streaming, offline downloads, and live sports — all in one cinematic app." },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const homepage = useQuery({ queryKey: ["homepage"], queryFn: api.homepage });
  const trending = useQuery({ queryKey: ["trending"], queryFn: api.trending });
  const hot = useQuery({ queryKey: ["hot"], queryFn: api.hot });

  const banners: BannerItem[] = [];
  const ops = homepage.data?.operatingList as any[] | undefined;
  if (ops) {
    for (const op of ops) {
      if (op?.banner?.items?.length) banners.push(...op.banner.items);
      if (op?.subjects?.length) {
        for (const s of op.subjects) {
          if (s?.cover?.url) {
            banners.push({
              id: s.subjectId,
              title: s.title,
              image: { url: s.cover.url, avgHueDark: s.cover.avgHueDark },
              subjectId: s.subjectId,
              subjectType: s.subjectType,
            });
          }
        }
      }
    }
  }

  const heroPool: BannerItem[] = banners.length
    ? banners.slice(0, 6)
    : (trending.data?.subjectList || []).slice(0, 6).map((s) => ({
        id: s.subjectId,
        title: s.title,
        image: { url: s.cover?.url || "", avgHueDark: s.cover?.avgHueDark },
        subjectId: s.subjectId,
        subjectType: s.subjectType,
      }));

  return (
    <div className="space-y-10 pb-10">
      <Hero banners={heroPool} />

      {trending.isLoading ? (
        <SkeletonRail />
      ) : (
        <Rail title="Trending now" subjects={trending.data?.subjectList || []} />
      )}

      {hot.data?.movie && <Rail title="🔥 Hot movies" subjects={hot.data.movie} />}
      {hot.data?.tv && <Rail title="Hot series" subjects={hot.data.tv} />}

      {ops?.map((op: any, i: number) => {
        if (op.type === "BANNER") return null;
        const subs: Subject[] = op.subjects?.filter((s: any) => s?.cover?.url) || [];
        if (!subs.length) return null;
        return <Rail key={i} title={op.title || "Featured"} subjects={subs} />;
      })}

      {(trending.isError || homepage.isError) && (
        <div className="px-4 text-sm text-muted-foreground md:px-8">
          Some content failed to load. Please refresh.
        </div>
      )}
    </div>
  );
}

function Hero({ banners }: { banners: BannerItem[] }) {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (banners.length < 2) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % banners.length), 6000);
    return () => clearInterval(t);
  }, [banners.length]);

  if (!banners.length) {
    return (
      <div className="flex h-[60vh] items-center justify-center md:h-[70vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const b = banners[idx];

  return (
    <div className="relative h-[68vh] min-h-[420px] w-full overflow-hidden md:h-[78vh]">
      {banners.map((bb, i) => (
        <img
          key={bb.id + i}
          src={bb.image.url}
          alt={bb.title}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${i === idx ? "opacity-100" : "opacity-0"}`}
          loading={i === 0 ? "eager" : "lazy"}
        />
      ))}
      <div className="absolute inset-0 bg-hero-fade" />
      <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/30 to-transparent" />

      <div className="relative flex h-full flex-col justify-end px-4 pb-12 md:px-12 md:pb-20">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.3em] text-primary">
          Featured · Moviary Original
        </p>
        <h1 className="font-display text-5xl leading-none text-white drop-shadow-2xl md:text-7xl lg:text-8xl">
          {b.title}
        </h1>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/watch/$id"
            params={{ id: b.subjectId }}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-90"
          >
            <Play className="h-4 w-4 fill-current" />
            Play now
          </Link>
          <Link
            to="/movie/$id"
            params={{ id: b.subjectId }}
            className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
          >
            <Info className="h-4 w-4" />
            More info
          </Link>
        </div>

        {banners.length > 1 && (
          <div className="mt-8 flex gap-1.5">
            {banners.map((_, i) => (
              <button
                key={i}
                onClick={() => setIdx(i)}
                aria-label={`Slide ${i + 1}`}
                className={`h-1 rounded-full transition-all ${i === idx ? "w-8 bg-primary" : "w-3 bg-white/40"}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SkeletonRail() {
  return (
    <div className="space-y-3 px-4 md:px-8">
      <div className="h-6 w-40 animate-pulse rounded bg-surface-2" />
      <div className="flex gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="aspect-[2/3] w-40 animate-pulse rounded-xl bg-surface-2" />
        ))}
      </div>
    </div>
  );
}
