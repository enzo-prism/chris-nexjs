/* ------------------------------------------------------------------ *
 * Seasonal layer: small, optional delight on top of the design system,
 * never a re-theme. See AGENTS.md "Seasonal layer".
 *
 * Pages are prerendered, so the season is decided in the browser by a
 * tiny <head> script (`buildSeasonScript`) that sets
 * <html data-cw-season="christmas"> before first paint. Decorations switch
 * on and off on the practice's local calendar day without a redeploy, and
 * every seasonal style in app/globals.css is keyed off that attribute.
 *
 * This module has no imports so `tsx scripts/seasonal.test.ts` can load it
 * directly.
 * ------------------------------------------------------------------ */

export const SEASON_ATTRIBUTE = "data-cw-season";

/** `?season=christmas` previews, `?season=off` opts out, `?season=auto` resets. */
export const SEASON_QUERY_PARAM = "season";
/** localStorage: "off" keeps decorations off in this browser. */
export const SEASON_OPT_OUT_KEY = "cw-season";
/** sessionStorage: "1" forces the season on for this tab (previews/QA). */
export const SEASON_PREVIEW_KEY = "cw-season-preview";

/** <html data-cw-phase>: "advent" | "eve" | "newyear" (see `seasonPhase`). */
export const SEASON_PHASE_ATTRIBUTE = "data-cw-phase";
/** <html data-cw-daypart>: "day" | "dusk" | "night" (see `seasonDaypart`). */
export const SEASON_DAYPART_ATTRIBUTE = "data-cw-daypart";
/** <html data-cw-motion>: "paused" (the visitor paused the looping
 *  decorations) or "still" (Save-Data: no motion at all). Absent = running. */
export const SEASON_MOTION_ATTRIBUTE = "data-cw-motion";
/** <html data-cw-moment="eve">: the once-per-session Christmas Eve moment
 *  plays on this page view. */
export const SEASON_MOMENT_ATTRIBUTE = "data-cw-moment";
/** localStorage: "paused" keeps the looping decorations paused. */
export const SEASON_PAUSE_KEY = "cw-season-motion";
/** `?phase=eve|newyear|advent` and `?daypart=day|dusk|night` preview the
 *  arc (only while the season is on). */
export const SEASON_PHASE_PARAM = "phase";
export const SEASON_DAYPART_PARAM = "daypart";

export type SeasonPhase = "advent" | "eve" | "newyear";
export type SeasonDaypart = "day" | "dusk" | "night";

export type SeasonName = "halloween" | "thanksgiving" | "christmas";

export type SeasonalTheme = {
  readonly id: string;
  readonly name: SeasonName;
  /** Inclusive local calendar days (YYYY-MM-DD) in `timeZone`. */
  readonly startsOn: string;
  readonly endsOn: string;
  readonly timeZone: string;
  /** Seasonal favicon swapped in after hydration. */
  readonly icon: string;
  /** Phases after the first ("advent"), by local start day (MM-DD). */
  readonly phases?: readonly (readonly [string, SeasonPhase])[];
  /** Local sunrise and sunset (minutes after midnight) by week, keyed by the
   *  first local day (MM-DD) each row applies to. */
  readonly sun?: readonly (readonly [string, number, number])[];
};

/** Dusk runs from this many minutes before local sunset to as many after. */
export const DUSK_HALF_WINDOW_MINUTES = 30;

export const halloween2026: SeasonalTheme = {
  id: "halloween-2026",
  name: "halloween",
  startsOn: "2026-10-01",
  endsOn: "2026-10-31",
  timeZone: "America/Los_Angeles",
  icon: "/seasonal/halloween-2026/icon.svg",
};

/** Thanksgiving (Thursday, November 26). Retired the day after, when
 *  Christmas took over; its art stays in public/seasonal/thanksgiving-2026/
 *  for reference and is no longer referenced. */
export const thanksgiving2026: SeasonalTheme = {
  id: "thanksgiving-2026",
  name: "thanksgiving",
  startsOn: "2026-11-01",
  endsOn: "2026-11-26",
  timeZone: "America/Los_Angeles",
  icon: "/seasonal/thanksgiving-2026/icon.svg",
};

/** From the day after Thanksgiving through New Year's Eve. Art lives in
 *  public/seasonal/christmas-2026/. */
export const christmas2026: SeasonalTheme = {
  id: "christmas-2026",
  name: "christmas",
  startsOn: "2026-11-27",
  endsOn: "2026-12-31",
  timeZone: "America/Los_Angeles",
  icon: "/seasonal/christmas-2026/icon.svg",
  // Advent until Dec 23, Christmas Eve and Day, then the New Year hand-off.
  phases: [
    ["12-24", "eve"],
    ["12-26", "newyear"],
  ],
  // Palo Alto (Cambridge Ave), Pacific Standard Time, rounded to the minute.
  sun: [
    ["11-27", 6 * 60 + 59, 16 * 60 + 53],
    ["12-01", 7 * 60 + 3, 16 * 60 + 51],
    ["12-08", 7 * 60 + 9, 16 * 60 + 50],
    ["12-15", 7 * 60 + 14, 16 * 60 + 51],
    ["12-22", 7 * 60 + 18, 16 * 60 + 54],
    ["12-29", 7 * 60 + 21, 16 * 60 + 58],
  ],
};

/** The season this build knows about, or null to ship no seasonal script. */
export const activeSeason: SeasonalTheme | null = christmas2026;

/** YYYY-MM-DD for `now` on the theme's local calendar. */
export function seasonLocalDate(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone,
  }).format(now);
}

export function isSeasonInRange(theme: SeasonalTheme, now: Date): boolean {
  const today = seasonLocalDate(now, theme.timeZone);
  return today >= theme.startsOn && today <= theme.endsOn;
}

/** Local month-day ("MM-DD") and minutes after local midnight for `now`. */
export function seasonLocalClock(now: Date, timeZone: string): { monthDay: string; minutes: number } {
  const parts: Record<string, string> = {};
  for (const part of new Intl.DateTimeFormat("en-CA", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).formatToParts(now)) {
    parts[part.type] = part.value;
  }
  return {
    monthDay: `${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

/** Where in December the season is on its local calendar. */
export function seasonPhase(theme: SeasonalTheme, now: Date): SeasonPhase {
  const { monthDay } = seasonLocalClock(now, theme.timeZone);
  let phase: SeasonPhase = "advent";
  for (const [startsOn, name] of theme.phases ?? []) {
    if (monthDay >= startsOn) phase = name;
  }
  return phase;
}

/** Day, dusk (sunset ± 30 minutes) or night on the practice's local clock. */
export function seasonDaypart(theme: SeasonalTheme, now: Date): SeasonDaypart {
  const rows = theme.sun ?? [];
  if (!rows.length) return "day";
  const { monthDay, minutes } = seasonLocalClock(now, theme.timeZone);
  let row = rows[0]!;
  for (const candidate of rows) if (monthDay >= candidate[0]) row = candidate;
  const [, sunrise, sunset] = row;
  if (minutes >= sunset - DUSK_HALF_WINDOW_MINUTES && minutes < sunset + DUSK_HALF_WINDOW_MINUTES) return "dusk";
  if (minutes >= sunset + DUSK_HALF_WINDOW_MINUTES || minutes < sunrise) return "night";
  return "day";
}

/** Client helper: the season the head script applied, if any. */
export function readActiveSeason(): string | null {
  if (typeof document === "undefined") return null;
  return document.documentElement.getAttribute(SEASON_ATTRIBUTE);
}

/** Client helper: true when the active season is switched on for this page. */
export function seasonIsOn(): boolean {
  return Boolean(activeSeason) && readActiveSeason() === activeSeason?.name;
}

/** Client helper: one-off seasonal motion is allowed for this visitor. */
export function seasonalMotionAllowed(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
    .connection;
  return !connection?.saveData;
}

/** Client helper: the visitor paused the looping decorations. */
export function seasonalLoopsPaused(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.getAttribute(SEASON_MOTION_ATTRIBUTE) === "paused";
}

/**
 * Inline <head> script. It runs synchronously before first paint, so
 * seasonal art never flashes in or shifts layout, and it fails closed (no
 * attribute) on any error. In season it also swaps the favicon links for the
 * seasonal icon, and keeps doing so with a MutationObserver because Next
 * can re-insert its metadata <link>s after hydration (apple-touch-icon is
 * left alone). It also restores the attribute if React strips it: a
 * hydration mismatch makes React client-render the whole document and reset
 * <html>'s attributes (seen on several routes in October 2026). Doing this
 * here keeps the seasonal layer out of the client
 * JS bundle. Storage access is individually guarded because
 * blocked site data makes even the `localStorage` getter throw.
 */
export function buildSeasonScript(theme: SeasonalTheme): string {
  const config = JSON.stringify({
    attribute: SEASON_ATTRIBUTE,
    name: theme.name,
    startsOn: theme.startsOn,
    endsOn: theme.endsOn,
    timeZone: theme.timeZone,
    param: SEASON_QUERY_PARAM,
    optOutKey: SEASON_OPT_OUT_KEY,
    previewKey: SEASON_PREVIEW_KEY,
    icon: theme.icon,
    phaseAttr: SEASON_PHASE_ATTRIBUTE,
    daypartAttr: SEASON_DAYPART_ATTRIBUTE,
    motionAttr: SEASON_MOTION_ATTRIBUTE,
    momentAttr: SEASON_MOMENT_ATTRIBUTE,
    pauseKey: SEASON_PAUSE_KEY,
    momentKey: `cw-season-moment:${theme.id}`,
    phaseParam: SEASON_PHASE_PARAM,
    daypartParam: SEASON_DAYPART_PARAM,
    phases: theme.phases ?? [],
    sun: theme.sun ?? [],
    dusk: DUSK_HALF_WINDOW_MINUTES,
  }).replace(/</g, "\\u003c");

  // The arc (phase, daypart, motion, Christmas Eve moment) runs after the
  // season attribute is set and is separately guarded, so a failure there
  // still leaves the plain season on.
  return `(function(c){try{
var d=document.documentElement;
function area(n){try{return window[n]||null}catch(e){return null}}
function get(s,k){try{return s?s.getItem(k):null}catch(e){return null}}
function put(s,k,v){try{if(s){if(v===null)s.removeItem(k);else s.setItem(k,v)}}catch(e){}}
var ls=area("localStorage"),ss=area("sessionStorage"),q=null,u=null;
try{u=new URLSearchParams(window.location.search);q=u.get(c.param)}catch(e){}
if(q==="off"){put(ls,c.optOutKey,"off");put(ss,c.previewKey,null)}
else if(q===c.name){put(ls,c.optOutKey,null);put(ss,c.previewKey,"1")}
else if(q==="auto"){put(ls,c.optOutKey,null);put(ss,c.previewKey,null)}
if(q==="off"||get(ls,c.optOutKey)==="off")return;
var on=q===c.name||get(ss,c.previewKey)==="1";
if(!on){var t=new Intl.DateTimeFormat("en-CA",{year:"numeric",month:"2-digit",day:"2-digit",timeZone:c.timeZone}).format(new Date());
on=/^\\d{4}-\\d{2}-\\d{2}$/.test(t)&&t>=c.startsOn&&t<=c.endsOn}
if(!on)return;
d.setAttribute(c.attribute,c.name);
var keep={};keep[c.attribute]=c.name;
function hold(){for(var k in keep)if(d.getAttribute(k)!==keep[k])d.setAttribute(k,keep[k])}
function set(k,v){keep[k]=v;d.setAttribute(k,v)}
try{(function(){
function clock(){var o={},p=new Intl.DateTimeFormat("en-CA",{month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZone:c.timeZone}).formatToParts(new Date());for(var i=0;i<p.length;i++)o[p[i].type]=p[i].value;return{md:o.month+"-"+o.day,m:+o.hour*60+ +o.minute}}
function pick(n,a){var v=u?u.get(n):null;return a.indexOf(v)>=0?v:null}
var k=clock(),ph=pick(c.phaseParam,["advent","eve","newyear"]),dp=pick(c.daypartParam,["day","dusk","night"]);
if(!ph){ph="advent";for(var i=0;i<c.phases.length;i++)if(k.md>=c.phases[i][0])ph=c.phases[i][1]}
set(c.phaseAttr,ph);
function part(k){var r=c.sun[0];if(!r)return"day";for(var i=0;i<c.sun.length;i++)if(k.md>=c.sun[i][0])r=c.sun[i];
return k.m>=r[2]-c.dusk&&k.m<r[2]+c.dusk?"dusk":k.m>=r[2]+c.dusk||k.m<r[1]?"night":"day"}
set(c.daypartAttr,dp||part(k));
if(!dp)setInterval(function(){try{set(c.daypartAttr,part(clock()))}catch(e){}},6e5);
var sd=false;try{sd=!!(navigator.connection&&navigator.connection.saveData)}catch(e){}
if(sd)d.setAttribute(c.motionAttr,"still");else if(get(ls,c.pauseKey)==="paused")d.setAttribute(c.motionAttr,"paused");
if(ph==="eve"&&window.location.pathname==="/"&&get(ss,c.momentKey)!=="1"){put(ss,c.momentKey,"1");set(c.momentAttr,"eve")}
})()}catch(e){}
try{new MutationObserver(hold).observe(d,{attributes:true,attributeFilter:Object.keys(keep)})}catch(e){}
function icons(){var l=document.querySelectorAll('link[rel~="icon"]');for(var i=0;i<l.length;i++){if(l[i].getAttribute("href")!==c.icon){l[i].setAttribute("href",c.icon);l[i].setAttribute("type","image/svg+xml")}}}
icons();try{new MutationObserver(icons).observe(document.head,{childList:true})}catch(e){}
}catch(e){}})(${config});`;
}
