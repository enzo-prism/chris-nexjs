"use client";

import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  SEASON_ATTRIBUTE,
  SEASON_MOTION_ATTRIBUTE,
  SEASON_PAUSE_KEY,
  activeSeason,
  buildSeasonScript,
  seasonalLoopsPaused,
  seasonalMotionAllowed,
  seasonIsOn,
} from "@shared/seasonal";

/*
 * Client pieces of the seasonal layer, used on the homepage and the
 * 404 page only (keep them out of shared chrome so other routes' JS budgets
 * stay put). See AGENTS.md "Seasonal layer".
 */

/**
 * 404 fallback: Next serves unmatched URLs as a client-rendered error shell
 * whose <head> never ran the server-rendered season script (React-inserted
 * inline scripts do not execute). Re-run the same script once.
 */
export function SeasonFallback(): null {
  useEffect(() => {
    if (!activeSeason || document.documentElement.hasAttribute(SEASON_ATTRIBUTE)) return;
    const script = document.createElement("script");
    script.text = buildSeasonScript(activeSeason);
    document.head.appendChild(script);
    script.remove();
  }, []);
  return null;
}

/**
 * Marks its box with `data-play` the first time it is mostly on screen, so
 * one-off seasonal CSS animations run where visitors can see them. Never
 * plays out of season, for reduced motion, or for Save-Data visitors.
 */
export function SeasonPlay({
  children,
  className = "",
  ariaHidden = false,
}: {
  readonly children: ReactNode;
  readonly className?: string;
  readonly ariaHidden?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [play, setPlay] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || !seasonIsOn() || !seasonalMotionAllowed()) return;
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        setPlay(true);
      },
      { threshold: 0.5 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      data-play={play ? "true" : undefined}
      aria-hidden={ariaHidden || undefined}
    >
      {children}
    </div>
  );
}

type Flake = {
  readonly layer: "far" | "mid" | "near";
  readonly left: number;
  readonly size: number;
  readonly duration: number;
  readonly delay: number;
  readonly sway: number;
  readonly drift: number;
};

const LAYERS = [
  // far: tiny, slow, faint · mid · near: large soft sprites, faster, drifting
  { layer: "far", desktop: 15, phone: 7, size: [2, 3.4], duration: [17, 24], sway: [3.4, 5], drift: 6 },
  { layer: "mid", desktop: 15, phone: 8, size: [4, 6.5], duration: [11, 15], sway: [2.6, 4], drift: 12 },
  { layer: "near", desktop: 10, phone: 5, size: [9, 15], duration: [7, 9.5], sway: [2, 3], drift: 22 },
] as const;

/** A deterministic, evenly spread snowfall (no Math.random: stable renders). */
function makeFlakes(phone: boolean): Flake[] {
  const flakes: Flake[] = [];
  let n = 0;
  for (const spec of LAYERS) {
    const count = phone ? spec.phone : spec.desktop;
    for (let i = 0; i < count; i++, n++) {
      // golden-ratio spacing keeps columns apart without clumping
      const a = (n * 0.618034 + 0.13) % 1;
      const b = (n * 0.414214 + 0.37) % 1;
      const c = (n * 0.732051 + 0.71) % 1;
      const duration = spec.duration[0] + (spec.duration[1] - spec.duration[0]) * b;
      flakes.push({
        layer: spec.layer,
        left: 2 + a * 96,
        size: spec.size[0] + (spec.size[1] - spec.size[0]) * c,
        duration,
        delay: -duration * ((a + b) % 1),
        sway: spec.sway[0] + (spec.sway[1] - spec.sway[0]) * a,
        drift: spec.drift * (0.6 + 0.4 * b) * (n % 2 ? 1 : -1),
      });
    }
  }
  return flakes;
}

/**
 * Layered snow over the homepage hero (40 flakes on desktop, 20 on phones,
 * CSS-animated transforms only). It loops while the hero is on screen and the
 * tab is visible, pauses with the "Pause holiday animations" control, and
 * never renders out of season, for reduced motion, or for Save-Data. In the
 * New Year week the nearest flakes turn to gold glints.
 */
export function HeroSnow({ className = "absolute inset-0" }: { readonly className?: string }) {
  const layerRef = useRef<HTMLDivElement>(null);
  const [flakes, setFlakes] = useState<Flake[] | null>(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer || !seasonIsOn() || !seasonalMotionAllowed()) return;
    setFlakes(makeFlakes(window.matchMedia("(max-width: 639px)").matches));

    let onScreen = true;
    const sync = () => {
      if (onScreen && document.visibilityState === "visible") layer.removeAttribute("data-idle");
      else layer.setAttribute("data-idle", "");
    };
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            onScreen = Boolean(entry?.isIntersecting);
            sync();
          });
    observer?.observe(layer);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className={`cw-season-only cw-snow pointer-events-none overflow-hidden ${className}`}
    >
      {flakes?.map((flake, index) => (
        <span
          key={index}
          className={`cw-flake cw-flake-${flake.layer}`}
          style={
            {
              left: `${flake.left.toFixed(2)}%`,
              "--size": `${flake.size.toFixed(1)}px`,
              "--duration": `${flake.duration.toFixed(2)}s`,
              "--delay": `${flake.delay.toFixed(2)}s`,
              "--sway": `${flake.sway.toFixed(2)}s`,
              "--drift": `${flake.drift.toFixed(1)}px`,
            } as CSSProperties
          }
        >
          <span />
        </span>
      ))}
    </div>
  );
}

const REACTION_MS = 1_400;

/**
 * The hero's "Pause holiday animations" control (WCAG 2.2.2), plus the tap
 * and click reactions on the homepage's seasonal pieces (`data-cw-tap`: the
 * light strands pluck, the Santa tooth waves, the ornament swings). Hidden,
 * and inert, under reduced motion and Save-Data, where nothing loops.
 */
export function SeasonControls({ className = "" }: { readonly className?: string }) {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!seasonIsOn()) return;
    // React can reset <html> after a hydration error: re-read the choice.
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(SEASON_PAUSE_KEY);
    } catch {
      // Storage is blocked: run, but the toggle still works for this page.
    }
    const root = document.documentElement;
    if (stored === "paused" && root.getAttribute(SEASON_MOTION_ATTRIBUTE) !== "still") {
      root.setAttribute(SEASON_MOTION_ATTRIBUTE, "paused");
    }
    setPaused(seasonalLoopsPaused());

    const timers = new Map<Element, number>();
    const onPointerDown = (event: PointerEvent) => {
      const target = (event.target as Element | null)?.closest?.("[data-cw-tap]");
      if (!target || !seasonalMotionAllowed()) return;
      if (root.getAttribute(SEASON_MOTION_ATTRIBUTE) === "still") return;
      window.clearTimeout(timers.get(target));
      target.removeAttribute("data-cw-react");
      // Restart the CSS reaction even mid-swing.
      void (target as HTMLElement).offsetWidth;
      target.setAttribute("data-cw-react", "");
      timers.set(
        target,
        window.setTimeout(() => target.removeAttribute("data-cw-react"), REACTION_MS),
      );
    };
    document.addEventListener("pointerdown", onPointerDown, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const toggle = () => {
    const next = !paused;
    const root = document.documentElement;
    if (next) root.setAttribute(SEASON_MOTION_ATTRIBUTE, "paused");
    else if (root.getAttribute(SEASON_MOTION_ATTRIBUTE) === "paused") root.removeAttribute(SEASON_MOTION_ATTRIBUTE);
    try {
      if (next) window.localStorage.setItem(SEASON_PAUSE_KEY, "paused");
      else window.localStorage.removeItem(SEASON_PAUSE_KEY);
    } catch {
      // Best effort only: the choice still applies to this page.
    }
    setPaused(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={paused}
      aria-label="Pause holiday animations"
      title={paused ? "Resume holiday animations" : "Pause holiday animations"}
      className={`cw-season-only cw-pause ${className}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="cw-pause-flake">
        <path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5M12 6 9.8 4M12 6l2.2-2M12 18l-2.2 2M12 18l2.2 2" />
      </svg>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="cw-pause-play">
        <path d="M8.5 6.2v11.6L18 12Z" />
      </svg>
    </button>
  );
}
