const BASE = "https://movieapi.xcasper.space/api";

async function get<T = any>(path: string, params?: Record<string, string | number | undefined>): Promise<T> {
  const url = new URL(BASE + path);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
    }
  }
  const res = await fetch(url.toString(), { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`API ${res.status}`);
  const json = await res.json();
  if (json && json.success === false) throw new Error(json.error || "Request failed");
  return (json?.data ?? json) as T;
}

export interface Subject {
  subjectId: string;
  subjectType: number;
  title: string;
  description?: string;
  releaseDate?: string;
  duration?: number;
  genre?: string;
  cover?: { url: string; width?: number; height?: number; avgHueDark?: string };
  countryName?: string;
  imdbRatingValue?: string;
  imdbRatingCount?: number;
  hasResource?: boolean;
  trailer?: any;
  detailPath?: string;
  totalSeasons?: number;
  totalEpisodes?: number;
  stills?: { url: string }[] | null;
}

export interface BannerItem {
  id: string;
  title: string;
  image: { url: string; avgHueDark?: string };
  url?: string;
  subjectId: string;
  subjectType: number;
}

export interface StreamItem {
  format: string;
  id: string;
  url: string;
  resolutions: string;
  size: string;
  duration: number;
  codecName: string;
  proxyUrl?: string;
  downloadUrl?: string;
}

export interface Staff {
  staffId: string;
  staffType: number;
  name: string;
  character?: string;
  avatar?: { url: string };
}

export interface Episode {
  episodeId?: string;
  se?: number;
  ep?: number;
  seasonNumber?: number;
  episodeNumber?: number;
  title?: string;
  cover?: { url: string };
  duration?: number;
}

export interface Caption {
  id?: string;
  lang?: string;
  language?: string;
  url: string;
  label?: string;
}

export const api = {
  homepage: () => get<any>("/homepage"),
  trending: () => get<{ subjectList: Subject[] }>("/trending"),
  hot: () => get<{ movie: Subject[]; tv?: Subject[] }>("/hot"),
  search: (keyword: string, page = 1) => get<{ items: Subject[]; pager: any }>("/search", { keyword, page }),
  searchSuggest: (keyword: string) => get<any>("/search/suggest", { keyword }),
  detail: (subjectId: string) =>
    get<{ subject: Subject; stars: Staff[]; episodes?: Episode[]; resource?: any; episodeVo?: Episode[] }>(
      "/detail",
      { subjectId },
    ),
  richDetail: (subjectId: string) => get<any>("/rich-detail", { subjectId }),
  browse: (params: Record<string, string | number | undefined> = {}) =>
    get<{ items: Subject[]; pager: any }>("/browse", params),
  recommend: (subjectId: string) => get<{ items: Subject[] }>("/recommend", { subjectId }),
  play: (subjectId: string, se?: number, ep?: number) =>
    get<{ streams: StreamItem[]; captions?: Caption[] }>("/play", { subjectId, se, ep }),
  captions: (subjectId: string, streamId?: string, se?: number, ep?: number) =>
    get<{ captions: Caption[] }>("/captions", { subjectId, streamId, se, ep }),
  bffStream: (subjectId: string, se?: number, ep?: number) =>
    get<{ streams: StreamItem[]; captions?: Caption[] }>("/bff/stream", { subjectId, se, ep }),
  staffDetail: (staffId: string) => get<any>("/staff/detail", { staffId }),
  staffWorks: (staffId: string) => get<{ items: Subject[] }>("/staff/works", { staffId }),
  staffRelated: (staffId: string) => get<{ items: Staff[] }>("/staff/related", { staffId }),
  live: () => get<{ matchList: any[] }>("/live"),
};

export function imageUrl(s?: { url?: string }) {
  return s?.url || "";
}

export function formatRuntime(sec?: number) {
  if (!sec) return "";
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}

export function formatBytes(bytes?: number | string) {
  const n = typeof bytes === "string" ? Number(bytes) : bytes ?? 0;
  if (!n) return "";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v >= 10 ? 0 : 1)} ${units[i]}`;
}