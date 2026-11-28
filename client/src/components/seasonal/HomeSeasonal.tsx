import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SeasonPlay } from "./SeasonalClient";

/*
 * Homepage pieces of the December (Christmas) seasonal layer. Every piece is
 * hidden by default (`.cw-season-only`) and only revealed by the
 * <html data-cw-season> attribute the head script sets before first paint,
 * so nothing shifts. Art is CSS background SVGs from public/seasonal/<id>/
 * (see app/globals.css) to keep the JS small. See AGENTS.md "Seasonal layer".
 *
 * `.cw-season-only` sets `display` outside Tailwind's layers, so it beats
 * utilities like `hidden lg:block` on the same element. Put breakpoint
 * visibility on an inner wrapper instead.
 */

const SPRIG_BOX =
  "-right-3 -top-9 h-20 w-20 sm:-right-8 sm:-top-12 sm:h-28 sm:w-28 lg:-right-12 lg:-top-14 lg:h-36 lg:w-36";

/**
 * A snowy pine bough with holly and a red ornament tucked behind the
 * top-right corner of the hero photo. Render before the photo frame so the
 * photo paints over it.
 */
export function HeroSprig() {
  return (
    <span
      aria-hidden="true"
      className={`cw-season-only cw-art cw-art-sprig cw-sprig pointer-events-none absolute ${SPRIG_BOX}`}
    />
  );
}

/** A tooth in a Santa hat and scarf peeking out from behind the hero photo
 *  (desktop only). Hovering it shows a little note (CSS only). */
export function HeroSantaTooth() {
  return (
    <div
      aria-hidden="true"
      className="cw-season-only absolute -left-14 bottom-24 z-10 w-24"
    >
      <div className="hidden lg:block">
        <span className="cw-art cw-art-santa cw-mascot-peek cw-mascot-note w-full" />
      </div>
    </div>
  );
}

/** "Merry Christmas" chip above the hero chips (frosted hero). */
export function SeasonalGreeting() {
  return (
    <div className="cw-season-only mb-3">
      <p className="inline-flex items-center gap-2 rounded-full border border-cranberry/25 bg-[#FBEDEE] py-1 pl-1.5 pr-3.5 text-xs font-semibold text-[#8E1B2B] sm:text-sm">
        <span aria-hidden="true" className="cw-art cw-art-holly w-5 shrink-0 sm:w-6" />
        Merry Christmas from Cambridge Ave
      </p>
    </div>
  );
}

// Wrapped gifts, a snowman, and pinecones at the foot of the redwoods in the
// hero's root band (positions follow public/brand/roots-ink.svg's tree bases).
const gifts: readonly { readonly art: string; readonly style: CSSProperties }[] = [
  { art: "cw-art-pinecone", style: { left: "calc(50% - 466px)", width: 15, animationDelay: "0.2s" } },
  { art: "cw-art-gift", style: { left: "calc(50% - 304px)", width: 34, animationDelay: "0.5s" } },
  { art: "cw-art-snowman", style: { left: "calc(50% - 22px)", width: 30, animationDelay: "0s" } },
  { art: "cw-art-pinecone", style: { left: "calc(50% + 196px)", width: 14, animationDelay: "0.8s" } },
  { art: "cw-art-gift-green", style: { left: "calc(50% + 416px)", width: 31, animationDelay: "0.35s" } },
];

/** Gifts, a snowman, and pinecones along the hero's redwood band. */
export function GiftRow() {
  return (
    <div aria-hidden="true" className="cw-season-only pointer-events-none absolute inset-x-0 top-[34px] h-12 sm:top-[46px]">
      {gifts.map(({ art, style }, i) => (
        <span key={i} className={`cw-art ${art} cw-gift absolute bottom-0`} style={style} />
      ))}
    </div>
  );
}

/** A red ornament that drops in on its thread once it scrolls into view,
 *  swings to rest, and sways when hovered. */
export function OrnamentDrop({ className = "" }: { readonly className?: string }) {
  return (
    <SeasonPlay ariaHidden className={`cw-season-only cw-ornament-wrap pointer-events-none absolute z-10 ${className}`}>
      <span className="cw-ornament pointer-events-auto block">
        <span className="cw-art cw-art-bauble block w-8 sm:w-9" />
      </span>
    </SeasonPlay>
  );
}

/** Hand-drawn candy-cane ribbon that draws itself under a word. */
export function SeasonalUnderline() {
  return (
    <span
      aria-hidden="true"
      className="cw-season-only cw-underline pointer-events-none absolute -bottom-[0.14em] left-0 h-[0.2em] w-full"
    />
  );
}

// Kept to the band's top edge and bottom corners so nothing sits behind the
// CTA buttons (right column) or the headline.
const bandSparkles: readonly { readonly art: string; readonly style: CSSProperties }[] = [
  { art: "cw-art-snowflake", style: { top: "5%", right: "20%", width: 18, rotate: "-18deg", animationDelay: "0s" } },
  { art: "cw-art-star", style: { top: "8%", right: "34%", width: 11, rotate: "14deg", animationDelay: "0.9s" } },
  { art: "cw-art-snowflake", style: { top: "6%", left: "58%", width: 12, rotate: "32deg", animationDelay: "1.1s" } },
  { art: "cw-art-star", style: { top: "5%", left: "3%", width: 13, rotate: "-12deg", animationDelay: "0.3s" } },
  { art: "cw-art-snowflake", style: { bottom: "5%", right: "3%", width: 16, rotate: "12deg", animationDelay: "0.7s" } },
  { art: "cw-art-star", style: { bottom: "4%", left: "46%", width: 10, rotate: "-8deg", animationDelay: "0.2s" } },
  { art: "cw-art-snowflake", style: { bottom: "7%", left: "2.5%", width: 12, rotate: "-40deg", animationDelay: "0.5s" } },
];

/** A holly sprig, snowflakes, and gold stars that twinkle on the
 *  "Ready when you are" band. */
export function CtaBandSnow() {
  return (
    <SeasonPlay
      className="cw-season-only cw-sparkle pointer-events-none absolute inset-0"
      ariaHidden
    >
      <span className="cw-art cw-art-holly cw-band-holly absolute right-4 top-3 w-10 sm:right-5 sm:top-4 sm:w-14" />
      {bandSparkles.map(({ art, style }, index) => (
        <span key={index} className={`cw-art ${art} cw-band-sparkle`} style={style} />
      ))}
    </SeasonPlay>
  );
}

// General, ADA-aligned home-care guidance. Keep it general: no claims about
// Dr. Wong's own advice, products, or outcomes.
const holidayTips = [
  {
    title: "Treats with the meal",
    body: "Saliva flows more during a meal, which helps rinse away sugar and acid. Cookies with dinner beat grazing on sweets all afternoon.",
  },
  {
    title: "Scissors, not teeth",
    body: "Tearing tape, tags, and packaging with your teeth can chip them. Keep scissors near the tree when it’s time to unwrap.",
  },
  {
    title: "Pack your toothbrush",
    body: "Traveling for the holidays? Bring a toothbrush, floss, and fluoride toothpaste, and keep brushing twice a day.",
  },
] as const;

/** Homepage seasonal band: three holiday tips and a checkup nudge, under a
 *  string of lights. */
export function HolidayTipsSection() {
  return (
    <section aria-labelledby="holiday-tips-title" className="cw-season-only bg-cream-100 pb-4 pt-16 sm:pt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SeasonPlay className="cw-table relative overflow-hidden rounded-[2rem] bg-evergreen-950 px-6 pb-6 pt-14 text-cream-100 shadow-lift sm:px-8 sm:pb-8 sm:pt-16 lg:px-10 lg:pb-10 lg:pt-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-gold-400/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -left-20 h-64 w-64 rounded-full bg-cranberry/35 blur-3xl"
          />
          <div aria-hidden="true" className="cw-snowfield pointer-events-none absolute inset-0" />
          <div aria-hidden="true" className="cw-lights pointer-events-none absolute inset-x-0 top-0 h-10" />
          <div className="relative grid gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.6fr)] lg:items-center lg:gap-12">
            <div>
              <div aria-hidden="true" className="flex items-end gap-1.5">
                <span className="cw-art cw-art-gift cw-hop w-11" />
                <span className="cw-art cw-art-gift-green cw-hop w-9" style={{ animationDelay: "0.18s" }} />
                <span className="cw-art cw-art-santa cw-hop w-14" style={{ animationDelay: "0.36s" }} />
              </div>
              <p className="mt-5 text-[0.8125rem] font-semibold uppercase tracking-[0.18em] text-gold-300">
                Merry Christmas
              </p>
              <h2 id="holiday-tips-title" className="mt-2 text-balance font-heading text-[1.9rem] font-medium leading-tight text-cream-50 sm:text-[2.3rem]">
                Tooth-friendly tips for a <em className="text-candle">merry</em> holiday season
              </h2>
              <Link
                href="/dental-cleaning-palo-alto"
                className="mt-5 inline-flex min-h-11 items-center gap-1.5 font-semibold text-candle underline decoration-gold-400/60 underline-offset-4 hover:decoration-candle"
              >
                Book a cleaning before the new year
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <ul className="grid gap-4 sm:grid-cols-3">
              {holidayTips.map((tip) => (
                <li key={tip.title} className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm">
                  <h3 className="font-semibold text-cream-50">{tip.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-cream-100/80">{tip.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </SeasonPlay>
      </div>
    </section>
  );
}
