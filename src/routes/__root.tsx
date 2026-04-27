import { Outlet, Link, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { Footer } from "@/components/Footer";
import { Toaster } from "@/components/ui/sonner";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-8xl text-gradient-primary">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Lost in the multiverse</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for has rolled credits.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-90"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Moviary — Stream movies, shows & live sports" },
      { name: "description", content: "Moviary is your cinematic streaming hub. Watch trending movies, hot series, live sports, and download for offline." },
      { name: "theme-color", content: "#0d0a14" },
      { property: "og:title", content: "Moviary — Stream movies, shows & live sports" },
      { property: "og:description", content: "Trending titles, HD streaming, offline downloads, and live sports — all in one cinematic app." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      {
        rel: "icon",
        href: "https://cdn.tmp.malvryx.dev/files/mxv_Gpy0P3g6f.jpeg",
      },
      {
        rel: "apple-touch-icon",
        href: "https://cdn.tmp.malvryx.dev/files/mxv_Gpy0P3g6f.jpeg",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 1000 * 60 * 5, retry: 1, refetchOnWindowFocus: false },
        },
      }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <Header />
        <main className="flex-1 pb-24 md:pb-12">
          <Outlet />
        </main>
        <Footer />
        <BottomNav />
        <Toaster theme="dark" position="bottom-center" />
      </div>
    </QueryClientProvider>
  );
}
