import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Loader2, Tv } from "lucide-react";

export const Route = createFileRoute("/live")({
  head: () => ({
    meta: [
      { title: "Live Sports — Moviary" },
      { name: "description", content: "Live sports streams: NBA, soccer, cricket and more." },
    ],
  }),
  component: LivePage,
});

function LivePage() {
  const live = useQuery({ queryKey: ["live"], queryFn: api.live, refetchInterval: 60_000 });
  const matches = live.data?.matchList || [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-10">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary-glow shadow-glow">
          <Tv className="h-6 w-6 text-primary-foreground" />
        </div>
        <div>
          <h1 className="font-display text-4xl tracking-wide md:text-5xl">Live Sports</h1>
          <p className="text-sm text-muted-foreground">NBA, NFL, soccer & more — live and replays</p>
        </div>
      </div>

      <div className="mt-8 space-y-3">
        {live.isLoading && (
          <div className="flex justify-center py-12">
            <Loader2 className="h-7 w-7 animate-spin text-primary" />
          </div>
        )}
        {matches.map((m: any) => (
          <MatchCard key={m.id} match={m} />
        ))}
        {!live.isLoading && !matches.length && (
          <p className="text-muted-foreground">No matches scheduled right now.</p>
        )}
      </div>
    </div>
  );
}

function MatchCard({ match }: { match: any }) {
  const isLive = match.status === "MatchOnLive" || match.statusLive === "Live";
  const ended = match.status === "MatchEnded";
  const date = match.startTime ? new Date(match.startTime).toLocaleString() : "";
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border/60 bg-surface p-4 transition hover:bg-surface-2">
      <div className="hidden w-24 text-center text-xs text-muted-foreground sm:block">
        <p className="font-semibold text-foreground">{match.league}</p>
        <p className="mt-0.5">{date}</p>
      </div>
      <div className="flex flex-1 items-center justify-around gap-3">
        <Team team={match.team1} />
        <div className="flex flex-col items-center text-xs text-muted-foreground">
          {isLive && (
            <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-foreground">
              ● Live
            </span>
          )}
          {ended && <span className="text-[10px] uppercase">Final</span>}
          <span className="mt-1 text-base font-bold text-foreground">
            {match.team1?.score ?? "-"} : {match.team2?.score ?? "-"}
          </span>
        </div>
        <Team team={match.team2} />
      </div>
    </div>
  );
}

function Team({ team }: { team: any }) {
  return (
    <div className="flex flex-1 flex-col items-center text-center">
      {team?.avatar && (
        <img src={team.avatar} alt={team.name} className="h-10 w-10 rounded-full object-contain" />
      )}
      <p className="mt-1 line-clamp-2 text-xs font-semibold">{team?.name}</p>
    </div>
  );
}