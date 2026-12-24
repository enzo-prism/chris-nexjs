"use client";

import { type ReactNode, useEffect } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { HelmetProvider } from "@/lib/helmet";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Router as WouterRouter } from "wouter";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import SupplementalContent from "@/components/common/SupplementalContent";
import HolidayHoursNotice from "@/components/common/HolidayHoursNotice";

// Loaded after hydration so the fixed quick-action bar stays out of every
// page's First Load JS (it is interaction-only chrome, like the consent
// banner below).
const MobileActionBar = dynamic(
  () => import("@/components/common/MobileActionBar"),
  { ssr: false, loading: () => null },
);
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import type { ChromeVariant } from "@/lib/chrome";

const GoogleAnalytics = dynamic(
  () => import("@/components/common/GoogleAnalytics"),
  { ssr: false, loading: () => null },
);

const HotjarTracking = dynamic(
  () => import("@/components/common/HotjarTracking"),
  { ssr: false, loading: () => null },
);

// October decorations stay off urgent-care, conversion, legal, and
// post-conversion pages (see AGENTS.md "Seasonal layer").
const QUIET_PATHS =
  /^\/(emergency-dental|schedule|zoom-whitening\/schedule|invisalign-consult|thank-you|privacy-policy|hipaa|terms|accessibility)\/?$/;

type AppPageShellProps = {
  readonly ssrPath?: string;
  readonly queryClientOverride?: QueryClient;
  readonly helmetContext?: unknown;
  readonly enableQueryClient?: boolean;
  readonly enableHelmet?: boolean;
  readonly chromeVariant?: ChromeVariant;
  readonly children?: ReactNode;
};

// The page Back or Forward just landed on. Module scope, because every page
// mounts its own shell and a ref would be gone by the time the effect runs.
let restoredPath: string | null = null;

// The page this document loaded with, until its shell has mounted once.
let landingPath: string | null = null;

if (typeof window !== "undefined") {
  landingPath = window.location.pathname;

  window.addEventListener("popstate", () => {
    restoredPath = window.location.pathname;
  });

  // Glide to a section on the same page. This is switched on per click, not in
  // CSS, because Firefox would also animate its own Back-button restoration
  // and stop partway down the page.
  let resetTimer = 0;
  document.addEventListener(
    "click",
    (event) => {
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href*='#']") : null;
      if (!link || link.pathname !== window.location.pathname || !link.hash) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const root = document.documentElement;
      root.style.scrollBehavior = "smooth";
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        root.style.scrollBehavior = "";
      }, 1000);
    },
    { capture: true },
  );
}

function ScrollToTop() {
  const pathname = usePathname() || "/";

  useEffect(() => {
    // Back and Forward return to where the visitor was; the browser restores
    // that position, and scrolling here as well would fight it.
    const restored = restoredPath === pathname;
    restoredPath = null;
    const landed = landingPath === pathname;
    landingPath = null;
    if (restored) return;

    // Respect hash deep links (e.g. /schedule#appointment): scrolling to the
    // top here would override the browser/router anchor scroll and dump the
    // visitor at the top of the page instead of the requested section.
    const hash = window.location.hash;
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: "instant" });
        return;
      }
    }
    // On a slow phone the visitor can be reading, or mid-tap, before the page
    // finishes starting up. Moving them to the top then would lose their place
    // and make the tap miss.
    if (landed) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}

export function AppPageShell({
  ssrPath,
  queryClientOverride,
  helmetContext,
  enableQueryClient = true,
  enableHelmet = true,
  chromeVariant = "default",
  children,
}: AppPageShellProps) {
  const client = queryClientOverride ?? queryClient;
  const pathname = usePathname() || ssrPath || "/";

  const shellContent = (
    <WouterRouter ssrPath={ssrPath}>
      <ScrollToTop />
      <GoogleAnalytics />
      <HotjarTracking />
      {/* Homepage entity schema lives in pages/Home.tsx (see note there). */}
      <a
        href="#main-content"
        className="skip-link"
        data-testid="skip-to-content"
      >
        Skip to main content
      </a>
      <Header variant={chromeVariant} />
      <main
        id="main-content"
        tabIndex={-1}
        className="outline-none"
        data-cw-quiet={QUIET_PATHS.test(pathname) || undefined}
      >
        {children}
        {chromeVariant === "default" ? <SupplementalContent /> : null}
        {/* The date-aware notice mounts after hydration. Keep it after the
            page content so it cannot shift the hero or booking entry point.
            /contact already shows the full notice beside the hours. */}
        {chromeVariant === "default" && !/^\/contact\/?$/.test(pathname) ? (
          <HolidayHoursNotice />
        ) : null}
      </main>
      <Footer variant={chromeVariant} />
      {chromeVariant === "default" ? (
        <>
          {/* Reserve space under the footer so the fixed mobile action bar
              never covers the last page content on small screens. */}
          <div
            aria-hidden="true"
            className="h-[calc(4.75rem+env(safe-area-inset-bottom))] bg-evergreen-950 md:hidden"
          />
          <MobileActionBar />
        </>
      ) : null}
    </WouterRouter>
  );

  const withHelmet = enableHelmet ? (
    <HelmetProvider context={helmetContext}>{shellContent}</HelmetProvider>
  ) : (
    shellContent
  );

  const withProviders = enableQueryClient ? (
    <QueryClientProvider client={client}>{withHelmet}</QueryClientProvider>
  ) : (
    withHelmet
  );

  return (
    <>
      {withProviders}
      <Toaster />
    </>
  );
}

export default AppPageShell;
