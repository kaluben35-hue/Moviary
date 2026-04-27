import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { downloads, history, type DownloadRecord, type HistoryRecord } from "@/lib/storage";
import { formatBytes } from "@/lib/api";
import { Download, Trash2, Play, History as HistoryIcon } from "lucide-react";

export const Route = createFileRoute("/downloads")({
  head: () => ({ meta: [{ title: "Downloads — Moviary" }] }),
  component: DownloadsPage,
});

function DownloadsPage() {
  const [items, setItems] = useState<DownloadRecord[]>([]);
  const [hist, setHist] = useState<HistoryRecord[]>([]);

  const refresh = async () => {
    try {
      setItems(await downloads.list());
      setHist(await history.list());
    } catch {}
  };

  useEffect(() => { refresh(); }, []);

  const remove = async (id: string) => {
    await downloads.remove(id);
    refresh();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-10">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary-glow shadow-glow">
          <Download className="h-6 w-6 text-primary-foreground" />
        </div>
        <div>
          <h1 className="font-display text-4xl tracking-wide md:text-5xl">Your Library</h1>
          <p className="text-sm text-muted-foreground">Offline downloads & continue watching</p>
        </div>
      </div>

      <h2 className="mt-10 mb-4 flex items-center gap-2 text-xl font-bold">
        <Download className="h-4 w-4 text-primary" /> Offline downloads
      </h2>
      {items.length === 0 ? (
        <p className="text-muted-foreground">
          Nothing downloaded yet. Open a movie and tap "Download for offline".
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {items.map((it) => (
            <div key={it.id} className="flex gap-3 overflow-hidden rounded-2xl border border-border/60 bg-surface p-3">
              <div className="h-24 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-surface-2">
                {it.cover && <img src={it.cover} alt={it.title} className="h-full w-full object-cover" />}
              </div>
              <div className="flex flex-1 flex-col">
                <p className="line-clamp-1 font-semibold">{it.title}</p>
                <p className="text-xs text-muted-foreground">
                  {it.resolution}p · {formatBytes(it.size)}
                </p>
                <div className="mt-auto flex gap-2">
                  <Link
                    to="/watch/$id"
                    params={{ id: it.subjectId }}
                    className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                  >
                    <Play className="h-3 w-3 fill-current" /> Play
                  </Link>
                  <button
                    onClick={() => remove(it.id)}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-2 px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3 w-3" /> Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <h2 className="mt-12 mb-4 flex items-center gap-2 text-xl font-bold">
        <HistoryIcon className="h-4 w-4 text-primary" /> Continue watching
      </h2>
      {hist.length === 0 ? (
        <p className="text-muted-foreground">No watch history yet.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {hist.map((h) => {
            const pct = h.duration ? Math.min(100, Math.round((h.position / h.duration) * 100)) : 0;
            return (
              <Link
                key={h.id}
                to="/watch/$id"
                params={{ id: h.subjectId }}
                className="group block overflow-hidden rounded-xl bg-surface ring-1 ring-border/50 transition hover:ring-primary/60"
              >
                <div className="relative aspect-[2/3] bg-surface-2">
                  {h.cover && <img src={h.cover} alt={h.title} className="h-full w-full object-cover" loading="lazy" />}
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-black/40">
                    <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <p className="line-clamp-1 px-2 py-2 text-xs font-semibold">{h.title}</p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}