import { Send } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-border/60 bg-surface/40 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground md:flex-row md:px-8">
        <p className="flex items-center gap-2">
          <span className="font-display text-base tracking-widest text-foreground">
            MOVIARY
          </span>
          <span className="text-xs">© {new Date().getFullYear()}</span>
        </p>
        <p className="flex items-center gap-1.5">
          <span>Powered by</span>
          <a
            href="https://t.me/hollymena"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-primary-glow px-3 py-1 font-display tracking-[0.25em] text-primary-foreground shadow-glow transition hover:scale-105"
          >
            <Send className="h-3.5 w-3.5 transition-transform group-hover:-rotate-12" />
            DENKI
          </a>
        </p>
      </div>
    </footer>
  );
}