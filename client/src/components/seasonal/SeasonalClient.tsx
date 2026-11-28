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
  activeSeason,
  buildSeasonScript,
  seasonalMotionAllowed,
  seasonIsOn,
  snowFlurryStorageKey,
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

const FLURRY_MS = 4_800;

// One flurry of snow over the hero photo: a few six-armed crystals and soft
// flakes on staggered columns. Every flake (delay + duration) lands within
// 5s (WCAG 2.2.2). `left` is a percentage of the photo's width.
const flakes = [
  { left: 6, size: 12, duration: 3.6, delay: 0, crystal: true },
  { left: 14, size: 6, duration: 3.2, delay: 0.5, crystal: false },
  { left: 22, size: 9, duration: 4.0, delay: 0.2, crystal: false },
  { left: 31, size: 15, duration: 3.9, delay: 0.7, crystal: true },
  { left: 39, size: 7, duration: 3.4, delay: 0.1, crystal: false },
  { left: 47, size: 11, duration: 4.2, delay: 0.4, crystal: true },
  { left: 55, size: 5, duration: 3.3, delay: 0.9, crystal: false },
  { left: 62, size: 10, duration: 3.8, delay: 0.3, crystal: false },
  { left: 70, size: 14, duration: 4.0, delay: 0.6, crystal: true },
  { left: 78, size: 6, duration: 3.5, delay: 0.15, crystal: false },
  { left: 85, size: 12, duration: 3.7, delay: 0.8, crystal: true },
  { left: 92, size: 8, duration: 4.1, delay: 0.35, crystal: false },
  { left: 18, size: 10, duration: 3.6, delay: 1.1, crystal: true },
  { left: 51, size: 8, duration: 3.5, delay: 1.2, crystal: false },
  { left: 74, size: 7, duration: 3.4, delay: 1.3, crystal: false },
] as const;

function Crystal() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M12 1.5v21M2.9 6.75l18.2 10.5M2.9 17.25l18.2-10.5M12 5.5 9.6 3.4M12 5.5l2.4-2.1M12 18.5l-2.4 2.1M12 18.5l2.4 2.1" />
    </svg>
  );
}

/**
 * A single snow flurry drifting down over the hero photo. Plays once per
 * session, only in season, only when the photo is on screen, and never for
 * reduced-motion or Save-Data visitors. `className` must place this box over
 * the photo (it fills its positioned parent by default).
 */
export function SnowFlurry({ className = "absolute inset-0" }: { readonly className?: string }) {
  const layerRef = useRef<HTMLDivElement>(null);
  const [snowing, setSnowing] = useState(false);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer || !activeSeason || !seasonIsOn() || !seasonalMotionAllowed()) return;
    if (typeof IntersectionObserver === "undefined") return;

    const key = snowFlurryStorageKey(activeSeason);
    let session: Storage | null = null;
    try {
      session = window.sessionStorage;
      if (session.getItem(key) === "1") return;
    } catch {
      // Storage is blocked: still snow once for this page view.
    }

    let timer: number | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        try {
          session?.setItem(key, "1");
        } catch {
          // Best effort only.
        }
        setSnowing(true);
        timer = window.setTimeout(() => setSnowing(false), FLURRY_MS + 200);
      },
      { threshold: 0.6 },
    );
    observer.observe(layer);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className={`cw-season-only cw-flurry pointer-events-none overflow-hidden ${className}`}
    >
      {snowing
        ? flakes.map((flake, index) => (
            <span
              key={index}
              className="cw-flake"
              style={
                {
                  left: `${flake.left}%`,
                  "--size": `${flake.size}px`,
                  "--duration": `${flake.duration}s`,
                  "--delay": `${flake.delay}s`,
                } as CSSProperties
              }
            >
              <span className={flake.crystal ? "cw-flake-crystal" : "cw-flake-dot"}>
                {flake.crystal ? <Crystal /> : null}
              </span>
            </span>
          ))
        : null}
    </div>
  );
}
