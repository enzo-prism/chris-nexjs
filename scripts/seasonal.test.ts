import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { runInNewContext } from "node:vm";
import {
  SEASON_ATTRIBUTE,
  SEASON_OPT_OUT_KEY,
  SEASON_PREVIEW_KEY,
  activeSeason,
  buildSeasonScript,
  christmas2026,
  thanksgiving2026,
  isSeasonInRange,
} from "../shared/seasonal";

// The whole Christmas season is on Pacific Standard Time (UTC-8), and it
// ends on New Year's Eve, so the last minute falls on January 1 in UTC.
const BEFORE_LAST_MINUTE = "2026-11-27T07:59:00Z"; // Nov 26 (Thanksgiving), 11:59pm PST
const START_MIDNIGHT = "2026-11-27T08:00:00Z"; // Nov 27, 12:00am PST
const END_LAST_MINUTE = "2027-01-01T07:59:00Z"; // Dec 31, 11:59pm PST
const AFTER_MIDNIGHT = "2027-01-01T08:00:00Z"; // Jan 1, 12:00am PST

describe("isSeasonInRange", () => {
  it("follows the practice's Pacific calendar day, not UTC", () => {
    assert.equal(isSeasonInRange(christmas2026, new Date(BEFORE_LAST_MINUTE)), false);
    assert.equal(isSeasonInRange(christmas2026, new Date(START_MIDNIGHT)), true);
    assert.equal(isSeasonInRange(christmas2026, new Date(END_LAST_MINUTE)), true);
    assert.equal(isSeasonInRange(christmas2026, new Date(AFTER_MIDNIGHT)), false);
  });

  it("hands over from Thanksgiving to Christmas at Pacific midnight on November 27", () => {
    assert.equal(activeSeason, christmas2026);
    assert.equal(isSeasonInRange(thanksgiving2026, new Date(BEFORE_LAST_MINUTE)), true);
    assert.equal(isSeasonInRange(thanksgiving2026, new Date(START_MIDNIGHT)), false);
  });

  it("is on for the rest of the season from launch day (November 28)", () => {
    assert.equal(isSeasonInRange(christmas2026, new Date("2026-11-28T20:00:00Z")), true);
    assert.equal(isSeasonInRange(christmas2026, new Date("2026-12-25T08:00:00Z")), true);
  });
});

type Store = Map<string, string> | "throws";

function storageArea(store: Map<string, string>) {
  return {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  };
}

/** Runs the real inline script against a fake browser. */
function runScript({
  now,
  search = "",
  local = new Map<string, string>(),
  session = new Map<string, string>(),
}: {
  now: string;
  search?: string;
  local?: Store;
  session?: Store;
}) {
  const attributes = new Map<string, string>();
  const iconLinks = [
    fakeLink("/favicon/favicon-32x32.png"),
    fakeLink("/favicon.ico"),
  ];
  const fixed = new Date(now).getTime();
  class FixedDate extends Date {
    constructor(...args: unknown[]) {
      if (args.length === 0) super(fixed);
      else super(...(args as [string]));
    }
  }
  const window: Record<string, unknown> = { location: { search, pathname: "/" } };
  for (const [name, store] of [
    ["localStorage", local],
    ["sessionStorage", session],
  ] as const) {
    Object.defineProperty(window, name, {
      get() {
        if (store === "throws") throw new Error("SecurityError: storage is blocked");
        return storageArea(store);
      },
    });
  }
  const document = {
    head: {},
    documentElement: {
      setAttribute: (name: string, value: string) => void attributes.set(name, value),
    },
    querySelectorAll: (selector: string) => {
      assert.equal(selector, 'link[rel~="icon"]');
      return iconLinks;
    },
  };

  runInNewContext(buildSeasonScript(christmas2026), {
    window,
    document,
    Date: FixedDate,
    Intl,
    URLSearchParams,
  });

  lastIconHrefs = iconLinks.map((link) => link.getAttribute("href"));
  return attributes.get(SEASON_ATTRIBUTE) ?? null;
}

let lastIconHrefs: (string | null)[] = [];

function fakeLink(href: string) {
  const attrs = new Map<string, string>([["href", href]]);
  return {
    getAttribute: (name: string) => attrs.get(name) ?? null,
    setAttribute: (name: string, value: string) => void attrs.set(name, value),
  };
}

describe("buildSeasonScript", () => {
  it("turns the season on only inside the date range", () => {
    assert.equal(runScript({ now: BEFORE_LAST_MINUTE }), null);
    assert.equal(runScript({ now: START_MIDNIGHT }), "christmas");
    assert.equal(runScript({ now: END_LAST_MINUTE }), "christmas");
    assert.equal(runScript({ now: AFTER_MIDNIGHT }), null);
  });

  it("previews out of season with ?season=christmas for the rest of the session", () => {
    const session = new Map<string, string>();
    assert.equal(runScript({ now: AFTER_MIDNIGHT, search: "?season=christmas", session }), "christmas");
    assert.equal(session.get(SEASON_PREVIEW_KEY), "1");
    assert.equal(runScript({ now: AFTER_MIDNIGHT, session }), "christmas");
  });

  it("opts a browser out with ?season=off and resets with ?season=auto", () => {
    const local = new Map<string, string>();
    assert.equal(runScript({ now: START_MIDNIGHT, search: "?season=off", local }), null);
    assert.equal(local.get(SEASON_OPT_OUT_KEY), "off");
    assert.equal(runScript({ now: START_MIDNIGHT, local }), null);
    assert.equal(runScript({ now: START_MIDNIGHT, search: "?season=auto", local }), "christmas");
    assert.equal(local.has(SEASON_OPT_OUT_KEY), false);
  });

  it("an explicit ?season=off wins over an active preview", () => {
    const session = new Map([[SEASON_PREVIEW_KEY, "1"]]);
    assert.equal(runScript({ now: START_MIDNIGHT, search: "?season=off", session }), null);
    assert.equal(session.has(SEASON_PREVIEW_KEY), false);
  });

  it("still follows the calendar (and honors ?season=) when storage is blocked", () => {
    assert.equal(runScript({ now: START_MIDNIGHT, local: "throws", session: "throws" }), "christmas");
    assert.equal(runScript({ now: AFTER_MIDNIGHT, local: "throws", session: "throws" }), null);
    assert.equal(
      runScript({ now: AFTER_MIDNIGHT, search: "?season=christmas", local: "throws", session: "throws" }),
      "christmas",
    );
  });

  it("swaps the favicon only while the season is on", () => {
    runScript({ now: START_MIDNIGHT });
    assert.deepEqual(lastIconHrefs, [christmas2026.icon, christmas2026.icon]);
    runScript({ now: AFTER_MIDNIGHT });
    assert.deepEqual(lastIconHrefs, ["/favicon/favicon-32x32.png", "/favicon.ico"]);
  });

  it("re-applies the attribute when React resets <html> after a hydration error", () => {
    assert.match(
      buildSeasonScript(christmas2026),
      /MutationObserver\(function\(\)\{if\(d\.getAttribute\(c\.attribute\)!==c\.name\)d\.setAttribute\(c\.attribute,c\.name\)\}\)\.observe\(d,\{attributes:true,attributeFilter:\[c\.attribute\]\}\)/,
    );
  });

  it("escapes markup in the inlined config", () => {
    assert.doesNotMatch(buildSeasonScript(christmas2026), /<\/?script/i);
  });
});

describe("seasonal layer boundaries", () => {
  const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

  it("ships the seasonal favicon and every art file the CSS references", () => {
    assert.ok(activeSeason);
    assert.ok(activeSeason.startsOn <= activeSeason.endsOn);
    assert.ok(
      existsSync(join(process.cwd(), "public", activeSeason.icon)),
      `${activeSeason.icon} is missing`,
    );
    const css = read("app/globals.css");
    const urls = [...css.matchAll(/url\("(\/seasonal\/[^"]+)"\)/g)].map((m) => m[1]!);
    assert.ok(urls.length >= 6, "expected seasonal art urls in globals.css");
    for (const url of urls) {
      assert.ok(url.startsWith(`/seasonal/${activeSeason.id}/`), `${url} is not in the active season folder`);
      assert.ok(existsSync(join(process.cwd(), "public", url)), `${url} is missing`);
    }
  });

  it("keeps seasonal components out of the shared footer chunk (route budgets)", () => {
    const footer = read("client/src/components/layout/Footer.tsx");
    assert.doesNotMatch(footer, /components\/seasonal|@shared\/seasonal/);
  });

  it("keeps the homepage H1 (and its seasonal underline) intact", () => {
    const hero = read("client/src/components/home/HomeHero.tsx");
    assert.match(
      hero,
      /Your <em>gentle, unhurried<\/em>\{" "\}\s*<span[^>]*>\s*Palo Alto\s*<SeasonalUnderline \/>\s*<\/span>\{" "\}\s*family dentist/,
    );
  });
});
