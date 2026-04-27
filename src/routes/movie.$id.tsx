import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api, formatRuntime } from "@/lib/api";
import { Rail } from "@/components/Rail";
import { Play, Star, Calendar, Globe, ArrowLeft, Share2, Film, X, Copy, Mail, MessageCircle, Send, Facebook, Twitter } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { Spinner } from "@/components/Spinner";
import { RatingWidget } from "@/components/RatingWidget";

export const Route = createFileRoute("/movie/$id")({
  loader: ({ params }) => ({ id: params.id }),
  head: () => ({ meta: [{ title: "Details — Moviary" }] }),
  component: MovieDetailPage,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <p className="text-destructive">Couldn't load this title: {error.message}</p>
        <button
          onClick={() => { router.invalidate(); reset(); }}
          className="mt-4 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
        >
          Retry
        </button>
      </div>
    );
  },
});

function MovieDetailPage() {
  const { id } = Route.useParams();
  const detail = useQuery({ queryKey: ["detail", id], queryFn: () => api.detail(id) });
  const recommend = useQuery({
    queryKey: ["recommend", id],
    queryFn: () => api.recommend(id),
    enabled: !!detail.data,
  });
  const [showTrailer, setShowTrailer] = useState(false);
  const [showShare, setShowShare] = useState(false);

  if (detail.isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Spinner size={72} label="Loading details" />
      </div>
    );
  }
  if (!detail.data) return null;

  const s = detail.data.subject;
  const stars = detail.data.stars || [];
  const cover = s.cover?.url;
  const hue = s.cover?.avgHueDark || "#1a1a22";

  const trailerUrl: string | undefined =
    (s.trailer && (s.trailer.url || s.trailer.proxyUrl || s.trailer.src)) || undefined;
  const trailerSearchUrl = `https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(
    `${s.title} ${s.releaseDate ? s.releaseDate.slice(0, 4) : ""} trailer`,
  )}&autoplay=1`;

  /**
   * Build a share URL that always points at the deployed app, even when the
   * page is rendered inside an iframe preview (where window.location is the
   * sandbox URL, not the user-facing one).
   */
  const buildShareUrl = (): string => {
    if (typeof window === "undefined") return "";
    const path = `/movie/${s.subjectId}`;
    // Try the top-level window first (works when not cross-origin sandboxed)
    try {
      if (window.top && window.top !== window.self) {
        const top = window.top.location;
        if (top?.origin) return `${top.origin}${path}`;
      }
    } catch {
      /* cross-origin — ignore */
    }
    return `${window.location.origin}${path}`;
  };

  const copyToClipboard = async (text: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        /* fallthrough */
      }
    }
    // Legacy fallback for non-secure contexts / older browsers
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };

  const shareUrl = buildShareUrl();
  const shareYear = s.releaseDate ? s.releaseDate.slice(0, 4) : "";
  const shareRating = s.imdbRatingValue ? `★ ${s.imdbRatingValue}/10` : "";
  const shareHeadline = `🎬 ${s.title}${shareYear ? ` (${shareYear})` : ""}`;
  const shareText = [shareHeadline, shareRating, "Watch on Moviary →"]
    .filter(Boolean)
    .join("\n");
  const sharePayload = `${shareText}\n${shareUrl}`;
  const shareEncoded = encodeURIComponent(sharePayload);
  const shareUrlEnc = encodeURIComponent(shareUrl);
  const shareTextEnc = encodeURIComponent(shareText);

  const shareTargets: { id: string; label: string; href?: string; color: string; icon: any; onClick?: () => void }[] = [
    {
      id: "whatsapp",
      label: "WhatsApp",
      href: `https://wa.me/?text=${shareEncoded}`,
      color: "bg-[#25D366]",
      icon: MessageCircle,
    },
    {
      id: "telegram",
      label: "Telegram",
      href: `https://t.me/share/url?url=${shareUrlEnc}&text=${shareTextEnc}`,
      color: "bg-[#229ED9]",
      icon: Send,
    },
    {
      id: "x",
      label: "X (Twitter)",
      href: `https://twitter.com/intent/tweet?text=${shareTextEnc}&url=${shareUrlEnc}`,
      color: "bg-black",
      icon: Twitter,
    },
    {
      id: "facebook",
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${shareUrlEnc}&quote=${shareTextEnc}`,
      color: "bg-[#1877F2]",
      icon: Facebook,
    },
    {
      id: "email",
      label: "Email",
      href: `mailto:?subject=${encodeURIComponent(`${s.title} — Moviary`)}&body=${shareEncoded}`,
      color: "bg-muted-foreground",
      icon: Mail,
    },
  ];

  const handleNativeShare = async () => {
    const canNativeShare =
      typeof navigator !== "undefined" &&
      typeof (navigator as any).share === "function";
    if (!canNativeShare) {
      toast.error("Native sharing not supported on this device");
      return;
    }
    try {
      await (navigator as any).share({
        title: `${s.title} — Moviary`,
        text: shareText,
        url: shareUrl,
      });
      setShowShare(false);
    } catch (err: any) {
      if (err?.name === "AbortError") return;
      toast.error("Couldn't open share sheet");
    }
  };

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(sharePayload);
    if (ok) toast.success("Link copied to clipboard");
    else toast.error("Couldn't copy link");
  };

  const canNativeShare =
    typeof navigator !== "undefined" && typeof (navigator as any).share === "function";

  return (
    <div className="pb-10">
      <div className="relative">
        <div
          className="absolute inset-0 -z-10"
          style={{ background: `linear-gradient(180deg, ${hue} 0%, var(--background) 100%)` }}
        />
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 pb-10 pt-6 md:flex-row md:px-8 md:pt-10">
          <Link
            to="/"
            className="absolute left-4 top-4 inline-flex items-center gap-1 text-sm text-white/80 hover:text-white md:hidden"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
          <div className="mx-auto w-48 flex-shrink-0 md:mx-0 md:w-64">
            {cover && (
              <img
                src={cover}
                alt={s.title}
                className="aspect-[2/3] w-full rounded-2xl object-cover shadow-card"
              />
            )}
          </div>
          <div className="flex-1">
            <h1 className="font-display text-4xl leading-none text-white drop-shadow md:text-6xl">
              {s.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-white/80">
              {s.imdbRatingValue && (
                <span className="inline-flex items-center gap-1">
                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  {s.imdbRatingValue}
                </span>
              )}
              {s.releaseDate && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {s.releaseDate.slice(0, 4)}
                </span>
              )}
              {s.countryName && (
                <span className="inline-flex items-center gap-1">
                  <Globe className="h-3.5 w-3.5" />
                  {s.countryName}
                </span>
              )}
              {s.duration ? <span>{formatRuntime(s.duration)}</span> : null}
              {s.totalEpisodes ? <span>{s.totalSeasons || 1}S · {s.totalEpisodes}E</span> : null}
            </div>

            {s.genre && (
              <div className="mt-3 flex flex-wrap gap-2">
                {s.genre.split(",").map((g) => (
                  <span key={g} className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur">
                    {g.trim()}
                  </span>
                ))}
              </div>
            )}

            {s.description && (
              <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/85 md:text-base">
                {s.description}
              </p>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/watch/$id"
                params={{ id: s.subjectId }}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-90"
              >
                <Play className="h-4 w-4 fill-current" />
                Watch now
              </Link>
              <button
                type="button"
                onClick={() => setShowTrailer(true)}
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <Film className="h-4 w-4" />
                Watch trailer
              </button>
              <button
                type="button"
                onClick={() => setShowShare(true)}
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <Share2 className="h-4 w-4" />
                Share
              </button>
            </div>

            <div className="mt-6 max-w-md">
              <RatingWidget subjectId={s.subjectId} title={s.title} />
            </div>
          </div>
        </div>
      </div>

      {showTrailer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur animate-fade-in"
          onClick={() => setShowTrailer(false)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-border bg-black shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowTrailer(false)}
              className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black/90"
              aria-label="Close trailer"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="aspect-video w-full">
              {trailerUrl ? (
                <video
                  src={trailerUrl}
                  controls
                  autoPlay
                  playsInline
                  className="h-full w-full"
                />
              ) : (
                <iframe
                  title={`${s.title} trailer`}
                  src={trailerSearchUrl}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {stars.length > 0 && (
        <section className="mt-6 px-4 md:px-8">
          <h2 className="mb-3 text-xl font-bold md:text-2xl">Cast</h2>
          <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
            {stars.map((st) => (
              <Link
                key={st.staffId}
                to="/actor/$id"
                params={{ id: st.staffId }}
                className="flex w-24 flex-shrink-0 flex-col items-center text-center"
              >
                <div className="h-20 w-20 overflow-hidden rounded-full bg-surface-2 ring-2 ring-border transition group-hover:ring-primary">
                  {st.avatar?.url ? (
                    <img src={st.avatar.url} alt={st.name} className="h-full w-full object-cover" loading="lazy" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                      {st.name?.charAt(0)}
                    </div>
                  )}
                </div>
                <p className="mt-2 line-clamp-1 text-xs font-semibold">{st.name}</p>
                {st.character && (
                  <p className="line-clamp-1 text-[10px] text-muted-foreground">{st.character}</p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {recommend.data?.items?.length ? (
        <div className="mt-8">
          <Rail title="More like this" subjects={recommend.data.items} />
        </div>
      ) : null}

      {showShare && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm animate-fade-in sm:items-center sm:p-4"
          onClick={() => setShowShare(false)}
        >
          <div
            className="relative w-full max-w-md overflow-hidden rounded-t-2xl border border-border bg-card shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowShare(false)}
              className="absolute right-3 top-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-muted text-foreground hover:bg-muted/70"
              aria-label="Close share"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="p-5">
              <h3 className="text-lg font-bold">Share this movie</h3>
              <p className="text-xs text-muted-foreground">Choose an app to share to</p>

              {/* Preview card */}
              <div className="mt-4 flex gap-3 rounded-xl border border-border bg-surface-2 p-3">
                {cover && (
                  <img
                    src={cover}
                    alt={s.title}
                    className="h-24 w-16 flex-shrink-0 rounded-md object-cover"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-bold">{s.title}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {s.imdbRatingValue && (
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                        {s.imdbRatingValue}
                      </span>
                    )}
                    {shareYear && <span>{shareYear}</span>}
                  </div>
                  <p className="mt-1 line-clamp-1 text-[10px] text-muted-foreground/80">
                    {shareUrl}
                  </p>
                </div>
              </div>

              {/* Share targets */}
              <div className="mt-5 grid grid-cols-4 gap-3">
                {shareTargets.map((t) => {
                  const Icon = t.icon;
                  return (
                    <a
                      key={t.id}
                      href={t.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setTimeout(() => setShowShare(false), 200)}
                      className="flex flex-col items-center gap-1.5 rounded-xl p-2 transition hover:bg-muted"
                    >
                      <span className={`inline-flex h-12 w-12 items-center justify-center rounded-full text-white ${t.color}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="text-[11px] font-medium">{t.label}</span>
                    </a>
                  );
                })}
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex flex-col items-center gap-1.5 rounded-xl p-2 transition hover:bg-muted"
                >
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Copy className="h-5 w-5" />
                  </span>
                  <span className="text-[11px] font-medium">Copy link</span>
                </button>
              </div>

              {canNativeShare && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
                >
                  <Share2 className="h-4 w-4" />
                  More options…
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}