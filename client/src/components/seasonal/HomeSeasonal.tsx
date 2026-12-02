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

type Bulb = { readonly x: number; readonly y: number; readonly r: number; readonly c: BulbColor };
type BulbColor = "warm" | "red" | "gold" | "green";

// Where the bulbs hang on public/seasonal/christmas-2026/garland.svg, as a
// percent of the garland box (600 x 130), with a slight hang angle.
const garlandBulbs: readonly Bulb[] = [
  { x: 11.3, y: 46.3, r: 4, c: "warm" },
  { x: 19.4, y: 54.3, r: 2, c: "red" },
  { x: 27.5, y: 55.7, r: -1, c: "gold" },
  { x: 35.6, y: 50.5, r: -3, c: "green" },
  { x: 43.7, y: 38.5, r: -6, c: "warm" },
  { x: 56.3, y: 38.5, r: 6, c: "red" },
  { x: 64.4, y: 50.5, r: 3, c: "gold" },
  { x: 72.5, y: 55.7, r: 1, c: "warm" },
  { x: 80.6, y: 54.3, r: -2, c: "green" },
  { x: 88.7, y: 46.3, r: -4, c: "red" },
];

// The phone/tablet strand: eight shallow scallops, a bulb in each dip.
const strandBulbs: readonly Bulb[] = (["red", "gold", "green", "warm", "red", "gold", "green", "warm"] as const).map(
  (c, i) => ({ x: 6.25 + i * 12.5, y: 48, r: i % 2 ? 5 : -5, c }),
);

function Bulbs({ bulbs }: { readonly bulbs: readonly Bulb[] }) {
  return bulbs.map((bulb, i) => (
    <span
      key={i}
      className={`cw-bulb cw-bulb-${bulb.c}`}
      style={{ left: `${bulb.x}%`, top: `${bulb.y}%`, rotate: `${bulb.r}deg`, "--i": i } as CSSProperties}
    >
      <i className="cw-bulb-halo" />
      <i className="cw-bulb-glass" />
    </span>
  ));
}

/**
 * The hero photo is the stage: a pine garland hung from its two top corners
 * and tied up with a velvet bow in the middle (so it never crosses Dr. Wong's
 * face), with a strand of lit bulbs woven through it. Tapping the garland
 * plucks the strand. Render inside the photo's positioned wrapper, after the
 * photo frame.
 */
export function HeroGarland() {
  return (
    <div aria-hidden="true" className="cw-season-only cw-garland-box pointer-events-none absolute -left-[3%] -right-[3%] top-0 z-[4]">
      <div className="cw-garland" data-cw-tap="pluck">
        <span className="cw-garland-art" />
        <Bulbs bulbs={garlandBulbs} />
        <span className="cw-tree-star" />
      </div>
    </div>
  );
}

/** Faint pools of coloured light the garland bulbs cast on the photo
 *  (screen-blended), and a soft evening fall-off at dusk and night so the
 *  bulbs read as the light source. Render inside the photo frame, above the
 *  image. */
export function HeroLightPools() {
  return (
    <>
      <span aria-hidden="true" className="cw-season-only cw-photo-evening pointer-events-none absolute inset-0" />
      <span aria-hidden="true" className="cw-season-only cw-pools pointer-events-none absolute inset-x-0 top-0 h-1/2" />
    </>
  );
}

/** A warm glow that comes up over the cream hero at dusk and after dark. */
export function HeroGlow() {
  return <span aria-hidden="true" className="cw-season-only cw-hero-glow pointer-events-none absolute inset-0 -z-10" />;
}

/** Phones and tablets: a light strand along the hero's top edge, inside the
 *  padding above the greeting, so the first screen opens on lights. */
export function HeroStrand() {
  return (
    <div aria-hidden="true" className="cw-season-only pointer-events-none absolute inset-x-0 top-0 z-[11]">
      <div className="cw-strand lg:hidden" data-cw-tap="pluck">
        <Bulbs bulbs={strandBulbs} />
      </div>
    </div>
  );
}

/**
 * The tooth in a Santa hat. Desktop: peeking over the photo's top-left corner
 * from behind the garland. Phones and tablets: in the hero's empty top-right
 * corner under the light strand. Tap or hover for a wave and a note.
 */
export function HeroSantaTooth({ placement }: { readonly placement: "photo" | "corner" }) {
  return placement === "photo" ? (
    <div aria-hidden="true" className="cw-season-only pointer-events-none absolute bottom-full left-[2%] z-[3] -mb-9 w-[25%] max-w-[9.5rem]">
      <div className="hidden lg:block">
        <span className="cw-mascot cw-mascot-note" data-cw-tap="wave">
          <span className="cw-art cw-art-santa cw-mascot-peek block w-full" />
        </span>
      </div>
    </div>
  ) : (
    <div aria-hidden="true" className="cw-season-only pointer-events-none absolute -right-1 -top-5 z-[12] w-11 min-[380px]:w-16 sm:-top-6 sm:w-20">
      <div className="lg:hidden">
        <span className="cw-mascot cw-mascot-note cw-mascot-note-left" data-cw-tap="wave">
          <span className="cw-art cw-art-santa cw-mascot-peek block w-full" />
        </span>
      </div>
    </div>
  );
}

/** "Merry Christmas" chip above the hero chips, set in the display face with
 *  a foil sheen. Eve adds a flourish; Dec 26 on it wishes a happy New Year. */
export function SeasonalGreeting() {
  const greetings = [
    { phase: "christmas", lead: "Merry Christmas", rest: "from Cambridge Ave" },
    { phase: "newyear", lead: "Happy New Year", rest: "from Cambridge Ave" },
  ] as const;
  return (
    <div className="cw-season-only mb-3">
      <p className="cw-greeting inline-flex items-center gap-2 rounded-full border py-1 pl-1.5 pr-3.5 text-xs font-semibold sm:text-sm">
        <span aria-hidden="true" className="cw-art cw-art-holly cw-greeting-holly w-5 shrink-0 sm:w-6" />
        {greetings.map(({ phase, lead, rest }) => (
          <span key={phase} className={`cw-greet cw-greet-${phase}`}>
            <span className="cw-foil">
              {lead}
              <span aria-hidden="true" className="cw-foil-sheen">
                {lead}
              </span>
            </span>{" "}
            {rest}
          </span>
        ))}
        <span aria-hidden="true" className="cw-greeting-spark" />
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
 *  swings to rest, and sways when hovered or tapped. */
export function OrnamentDrop({ className = "" }: { readonly className?: string }) {
  return (
    <SeasonPlay ariaHidden className={`cw-season-only cw-ornament-wrap pointer-events-none absolute z-10 ${className}`}>
      <span className="cw-ornament pointer-events-auto block" data-cw-tap="swing">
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
      className="cw-season-only cw-underline pointer-events-none absolute bottom-[0.02em] left-0 h-[0.17em] w-full"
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
          <div aria-hidden="true" className="cw-lights-pool pointer-events-none absolute inset-x-0 top-0 h-24" />
          <div aria-hidden="true" className="cw-lights pointer-events-none absolute inset-x-0 top-0 h-10">
            <span className="cw-lights-b absolute inset-0" />
          </div>
          <div className="relative grid gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.6fr)] lg:items-center lg:gap-12">
            <div>
              <div aria-hidden="true" className="flex items-end gap-1.5">
                <span className="cw-art cw-art-gift cw-hop w-11" />
                <span className="cw-art cw-art-gift-green cw-hop w-9" style={{ animationDelay: "0.18s" }} />
                <span className="cw-art cw-art-santa cw-hop w-14" style={{ animationDelay: "0.36s" }} />
              </div>
              <p className="mt-5 text-[0.8125rem] font-semibold uppercase tracking-[0.18em] text-gold-300">
                <span className="cw-greet cw-greet-christmas">Merry Christmas</span>
                <span className="cw-greet cw-greet-newyear">Happy New Year</span>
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
