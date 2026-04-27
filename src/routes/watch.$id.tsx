import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api, formatBytes, type StreamItem, type Episode, type Caption } from "@/lib/api";
import { downloads, downloadToBlob, history } from "@/lib/storage";
import { ArrowLeft, Download, Loader2, Check, X, SkipForward, Subtitles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Spinner } from "@/components/Spinner";

export const Route = createFileRoute("/watch/$id")({
  validateSearch: z.object({
    se: z.coerce.number().optional(),
    ep: z.coerce.number().optional(),
  }),
  head: () => ({ meta: [{ title: "Watch — Moviary" }] }),
  component: WatchPage,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <p className="text-destructive">Couldn't load player: {error.message}</p>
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

function WatchPage() {
  const { id } = Route.useParams();
  const { se, ep } = Route.useSearch();
  const navigate = useNavigate();
  const detail = useQuery({ queryKey: ["detail", id], queryFn: () => api.detail(id) });
  const play = useQuery({
    queryKey: ["play", id, se, ep],
    queryFn: () => api.play(id, se, ep),
  });

  const episodes: Episode[] = useMemo(() => {
    const d = detail.data as any;
    return (d?.episodes || d?.episodeVo || []) as Episode[];
  }, [detail.data]);

  const recommend = useQuery({
    queryKey: ["recommend", id],
    queryFn: () => api.recommend(id),
    enabled: !!detail.data && episodes.length === 0,
  });

  const streams = useMemo(() => {
    const list = play.data?.streams || [];
    return [...list].sort((a, b) => Number(b.resolutions || 0) - Number(a.resolutions || 0));
  }, [play.data]);

  const [selected, setSelected] = useState<StreamItem | null>(null);
  const [localUrl, setLocalUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [downloaded, setDownloaded] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [subtitleIndex, setSubtitleIndex] = useState<number>(-1); // -1 = off
  const videoRef = useRef<HTMLVideoElement>(null);

  const captions: Caption[] = useMemo(() => {
    return (play.data as any)?.captions || [];
  }, [play.data]);

  // When captions change (new stream), default to first track
  useEffect(() => {
    setSubtitleIndex(captions.length > 0 ? 0 : -1);
  }, [captions]);

  // Apply selected subtitle to the <video>'s textTracks
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const apply = () => {
      const tracks = v.textTracks;
      for (let i = 0; i < tracks.length; i++) {
        tracks[i].mode = i === subtitleIndex ? "showing" : "disabled";
      }
    };
    apply();
    // textTracks may not be ready immediately on iOS — re-apply on metadata load
    v.addEventListener("loadedmetadata", apply);
    return () => v.removeEventListener("loadedmetadata", apply);
  }, [subtitleIndex, captions, localUrl, selected?.id]);

  // Determine current episode index + next item for autoplay
  const currentEpIndex = useMemo(() => {
    if (!episodes.length) return -1;
    return episodes.findIndex(
      (e) => (e.se ?? e.seasonNumber) === se && (e.ep ?? e.episodeNumber) === ep,
    );
  }, [episodes, se, ep]);

  const nextEpisode: Episode | null = useMemo(() => {
    if (!episodes.length) return null;
    const idx = currentEpIndex >= 0 ? currentEpIndex : 0;
    return episodes[idx + 1] || null;
  }, [episodes, currentEpIndex]);

  const nextRecommended = recommend.data?.items?.[0];

  useEffect(() => {
    setSelected(null);
    setLocalUrl(null);
    setDownloaded(false);
  }, [id, se, ep]);

  useEffect(() => {
    if (streams.length && !selected) setSelected(streams[0]);
  }, [streams, selected]);

  // Check existing offline copy
  useEffect(() => {
    let revoke: string | null = null;
    (async () => {
      try {
        const key = se != null && ep != null ? `${id}:${se}:${ep}` : id;
        const rec = await downloads.get(key);
        if (rec) {
          const url = URL.createObjectURL(rec.blob);
          revoke = url;
          setLocalUrl(url);
          setDownloaded(true);
        }
      } catch {}
    })();
    return () => {
      if (revoke) URL.revokeObjectURL(revoke);
    };
  }, [id, se, ep]);

  // Save watch history
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !detail.data) return;
    const save = () => {
      const s = detail.data!.subject;
      history.upsert({
        id,
        subjectId: id,
        title: s.title,
        cover: s.cover?.url || "",
        position: v.currentTime,
        duration: v.duration || 0,
        updatedAt: Date.now(),
      }).catch(() => {});
    };
    const t = setInterval(save, 10000);
    return () => { clearInterval(t); save(); };
  }, [detail.data, id]);

  const startDownload = async () => {
    if (!selected || !detail.data) return;
    try {
      setProgress(0);
      const url = selected.proxyUrl || selected.url;
      const { blob, mime } = await downloadToBlob(url, (loaded, total) => {
        if (total) setProgress(Math.round((loaded / total) * 100));
      });
      const s = detail.data.subject;
      const key = se != null && ep != null ? `${id}:${se}:${ep}` : id;
      const titleWithEp =
        se != null && ep != null ? `${s.title} — S${se}E${ep}` : s.title;
      await downloads.save({
        id: key,
        subjectId: id,
        title: titleWithEp,
        cover: s.cover?.url || "",
        resolution: selected.resolutions,
        size: blob.size,
        duration: selected.duration,
        blob,
        mime,
        createdAt: Date.now(),
      });
      const local = URL.createObjectURL(blob);
      setLocalUrl(local);
      setDownloaded(true);
      setProgress(null);
      toast.success("Downloaded for offline viewing");
    } catch (e: any) {
      setProgress(null);
      toast.error(`Download failed: ${e.message || e}`);
    }
  };

  // Autoplay-next countdown when video ends
  const playNext = () => {
    setCountdown(null);
    if (nextEpisode) {
      const nse = nextEpisode.se ?? nextEpisode.seasonNumber;
      const nep = nextEpisode.ep ?? nextEpisode.episodeNumber;
      navigate({ to: "/watch/$id", params: { id }, search: { se: nse, ep: nep } });
    } else if (nextRecommended) {
      navigate({ to: "/watch/$id", params: { id: nextRecommended.subjectId }, search: {} });
    }
  };

  useEffect(() => {
    if (countdown == null) return;
    if (countdown <= 0) {
      playNext();
      return;
    }
    const t = setTimeout(() => setCountdown((c) => (c == null ? null : c - 1)), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const onVideoEnded = () => {
    if (nextEpisode || nextRecommended) setCountdown(5);
  };

  const subject = detail.data?.subject;
  const playableSrc = localUrl || selected?.proxyUrl || selected?.url || "";

  return (
    <div className="bg-black">
      <div className="relative aspect-video w-full max-h-[80vh] bg-black">
        <Link
          to="/movie/$id"
          params={{ id }}
          className="absolute left-4 top-4 z-10 inline-flex items-center gap-1 rounded-full bg-black/60 px-3 py-1.5 text-sm text-white backdrop-blur hover:bg-black/80"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        {play.isLoading ? (
          <div className="flex h-full items-center justify-center">
            <Spinner size={72} label="Loading stream" />
          </div>
        ) : playableSrc ? (
          <>
            <video
              ref={videoRef}
              src={playableSrc}
              controls
              autoPlay
              playsInline
              crossOrigin="anonymous"
              poster={subject?.cover?.url}
              onEnded={onVideoEnded}
              className="h-full w-full object-contain"
            >
              {captions.map((c, i) => (
                <track
                  key={c.id || c.url || i}
                  kind="subtitles"
                  src={c.url}
                  srcLang={c.lang || c.language || "en"}
                  label={c.label || c.language || c.lang || `Track ${i + 1}`}
                />
              ))}
            </video>

            {countdown !== null && (
              <div className="absolute bottom-20 right-4 z-20 w-72 rounded-2xl border border-white/15 bg-black/85 p-4 text-white shadow-2xl backdrop-blur">
                <p className="text-xs uppercase tracking-wider text-white/60">
                  Up next in {countdown}s
                </p>
                <p className="mt-1 line-clamp-2 text-sm font-semibold">
                  {nextEpisode
                    ? nextEpisode.title ||
                      `S${nextEpisode.se ?? nextEpisode.seasonNumber} · E${
                        nextEpisode.ep ?? nextEpisode.episodeNumber
                      }`
                    : nextRecommended?.title}
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={playNext}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"
                  >
                    <SkipForward className="h-3.5 w-3.5" /> Play now
                  </button>
                  <button
                    onClick={() => setCountdown(null)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
                  >
                    <X className="h-3.5 w-3.5" /> Cancel
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex h-full items-center justify-center text-white">
            No stream available for this title.
          </div>
        )}
      </div>

      <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 md:px-8">
        {subject && (
          <div>
            <h1 className="font-display text-3xl tracking-wide md:text-4xl">{subject.title}</h1>
            {se != null && ep != null && (
              <p className="mt-1 text-sm text-muted-foreground">
                Season {se} · Episode {ep}
              </p>
            )}
            {subject.description && (
              <p className="mt-2 max-w-3xl text-sm text-muted-foreground md:text-base">{subject.description}</p>
            )}
          </div>
        )}

        {episodes.length > 0 && (
          <section>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Episodes
            </h3>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10">
              {episodes.map((e, idx) => {
                const ese = e.se ?? e.seasonNumber;
                const eep = e.ep ?? e.episodeNumber ?? idx + 1;
                const active = ese === se && eep === ep;
                return (
                  <button
                    key={`${ese}-${eep}-${idx}`}
                    onClick={() =>
                      navigate({
                        to: "/watch/$id",
                        params: { id },
                        search: { se: ese, ep: eep },
                      })
                    }
                    className={`aspect-video rounded-lg border text-xs font-semibold transition hover-lift ${
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-surface hover:bg-surface-2"
                    }`}
                    title={e.title}
                  >
                    {ese ? `S${ese}·` : ""}E{eep}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {captions.length > 0 && (
          <section>
            <h3 className="mb-3 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              <Subtitles className="h-4 w-4" /> Subtitles
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSubtitleIndex(-1)}
                className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                  subtitleIndex === -1
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface hover:bg-surface-2"
                }`}
              >
                Off
              </button>
              {captions.map((c, i) => {
                const label =
                  c.label || c.language || c.lang || `Track ${i + 1}`;
                return (
                  <button
                    key={c.id || c.url || i}
                    onClick={() => setSubtitleIndex(i)}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                      subtitleIndex === i
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-surface hover:bg-surface-2"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {streams.length > 0 && (
          <section>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Quality
            </h3>
            <div className="flex flex-wrap gap-2">
              {streams.map((st) => (
                <button
                  key={st.id}
                  onClick={() => { setSelected(st); setLocalUrl(null); setDownloaded(false); }}
                  className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                    selected?.id === st.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface hover:bg-surface-2"
                  }`}
                >
                  {st.resolutions}p · {formatBytes(st.size)}
                </button>
              ))}
            </div>
          </section>
        )}

        <section>
          <button
            onClick={startDownload}
            disabled={!selected || progress !== null || downloaded}
            className="inline-flex items-center gap-2 rounded-full bg-surface-2 px-5 py-2.5 text-sm font-semibold transition hover:bg-surface-3 disabled:opacity-60"
          >
            {downloaded ? (
              <>
                <Check className="h-4 w-4 text-primary" /> Saved offline
              </>
            ) : progress !== null ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Downloading {progress}%
              </>
            ) : (
              <>
                <Download className="h-4 w-4" /> Download for offline
              </>
            )}
          </button>
          {progress !== null && (
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
              <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}