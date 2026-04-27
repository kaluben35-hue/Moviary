import { Film } from "lucide-react";

interface SpinnerProps {
  size?: number;
  label?: string;
  className?: string;
}

/**
 * Moviary signature loader — a film-reel icon orbited by a glowing ring.
 */
export function Spinner({ size = 64, label, className = "" }: SpinnerProps) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${className}`}>
      <div className="relative" style={{ width: size, height: size }}>
        {/* Pulse halo */}
        <span
          className="absolute inset-0 rounded-full bg-primary/30 animate-pulse-ring"
          aria-hidden
        />
        {/* Orbiting gradient ring */}
        <span
          className="absolute inset-0 rounded-full animate-orbit"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg, var(--primary) 280deg, transparent 360deg)",
            mask: "radial-gradient(circle, transparent 56%, #000 58%)",
            WebkitMask:
              "radial-gradient(circle, transparent 56%, #000 58%)",
          }}
          aria-hidden
        />
        {/* Inner film icon */}
        <span
          className="absolute inset-0 flex items-center justify-center text-primary animate-float"
          aria-hidden
        >
          <Film className="h-1/2 w-1/2" />
        </span>
      </div>
      {label && (
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
          {label}
        </p>
      )}
    </div>
  );
}

export function FullPageSpinner({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Spinner size={80} label={label} />
    </div>
  );
}