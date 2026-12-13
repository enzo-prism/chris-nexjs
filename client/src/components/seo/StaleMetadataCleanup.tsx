"use client";

import { useEffect } from "react";

/**
 * Removes metadata tags that Next.js leaves behind after an early client-side
 * navigation (vercel/next.js#101842).
 *
 * The server renders metadata inside a Suspense boundary and hoists the tags
 * into <head>. When a visitor follows a <Link> before that boundary has
 * hydrated, React has no fiber for the hoisted tags, so it cannot remove them
 * when the new route commits. The previous page's <title>, description,
 * canonical, robots, Open Graph and Twitter tags then stay in <head> next to
 * the new page's tags, for example two <link rel="canonical"> elements.
 *
 * React marks every DOM node it owns with an internal "__reactFiber$…"
 * property. Once the app has hydrated, any metadata tag without that mark is
 * an orphan left by the server render, so it can be removed safely. Tags that
 * React owns, and tags that are not page metadata (stylesheets, preloads,
 * icons, manifest), are never touched.
 */

const METADATA_SELECTOR = [
  "title",
  'meta[name="description"]',
  'meta[name="robots"]',
  'meta[name^="twitter:"]',
  'meta[property^="og:"]',
  'meta[property^="article:"]',
  'link[rel="canonical"]',
  'link[rel="alternate"]',
  // react-helmet-async marks the tags it manages with data-rh. Helmet owns
  // their lifecycle, and Next-hoisted orphans never carry the attribute.
].map((selector) => `${selector}:not([data-rh])`).join(",");

function isOwnedByReact(node: Element): boolean {
  for (const key in node) {
    if (key.startsWith("__reactFiber$")) return true;
  }
  return false;
}

/** Removes orphaned metadata tags, but only once React metadata is present. */
export function removeOrphanedMetadata(head: HTMLHeadElement): number {
  const tags = Array.from(head.querySelectorAll(METADATA_SELECTOR));
  // Before hydration the server tags are not owned yet; removing them then
  // would strip the metadata that crawlers and no-JS visitors rely on. Only
  // clean up once React owns the canonical, which it does after hydration.
  const canonicalOwned = tags.some(
    (tag) => tag.matches('link[rel="canonical"]') && isOwnedByReact(tag),
  );
  if (!canonicalOwned) return 0;
  let removed = 0;
  for (const tag of tags) {
    if (!isOwnedByReact(tag)) {
      tag.remove();
      removed += 1;
    }
  }
  return removed;
}

export function StaleMetadataCleanup() {
  useEffect(() => {
    const head = document.head;
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        removeOrphanedMetadata(head);
      });
    };
    // Hydration itself claims the server tags, so check once on mount and then
    // whenever <head> changes (each route commit adds the new page's tags).
    schedule();
    const observer = new MutationObserver(schedule);
    observer.observe(head, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}

export default StaleMetadataCleanup;
