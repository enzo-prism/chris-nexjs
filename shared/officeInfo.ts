export const officeInfo = {
  name: "Christopher B. Wong, DDS",
  phoneE164: "+16503266319",
  address: {
    line1: "409 Cambridge Ave",
    line2: "Palo Alto, CA 94306",
    city: "Palo Alto",
    region: "CA",
    postalCode: "94306",
    country: "US",
  },
  mapUrl:
    "https://www.google.com/maps/place/Christopher+B.+Wong,+DDS/@37.426868,-122.1480673,17z/data=!3m1!4b1!4m6!3m5!1s0x808fbae5dc7c3f7d:0x4f5fe523f9acd432!8m2!3d37.426868!4d-122.145487!16s%2Fg%2F1tvw54x_",
  // Public Google Place ID for the same Business Profile as mapUrl / reviewUrl.
  // A Places API key is still required before this can fetch a live count.
  googlePlaceId: "ChIJfT983OW6j4ARMtSs-SPlX08",
  // Opens the Google review dialog for the practice's Business Profile
  // (place id derived from the same listing as mapUrl).
  reviewUrl:
    "https://search.google.com/local/writereview?placeid=ChIJfT983OW6j4ARMtSs-SPlX08",
  hours: {
    monday: "8:00 AM - 5:00 PM",
    tuesday: "8:00 AM - 5:00 PM",
    wednesday: "8:00 AM - 3:00 PM",
    thursday: "8:00 AM - 5:00 PM",
    friday: "8:00 AM - 4:00 PM",
    saturday: "Closed",
    sunday: "Closed",
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Thursday"],
      opens: "08:00",
      closes: "17:00",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "Wednesday",
      opens: "08:00",
      closes: "15:00",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "Friday",
      opens: "08:00",
      closes: "16:00",
    },
  ],
  specialOpeningHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "Friday",
      opens: "00:00",
      closes: "00:00",
      validFrom: "2026-06-19",
      validThrough: "2026-06-19",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "Wednesday",
      opens: "08:00",
      closes: "15:00",
      validFrom: "2026-06-24",
      validThrough: "2026-06-24",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "Thursday",
      opens: "08:00",
      closes: "15:00",
      validFrom: "2026-06-25",
      validThrough: "2026-06-25",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "Friday",
      opens: "08:00",
      closes: "13:00",
      validFrom: "2026-06-26",
      validThrough: "2026-06-26",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "Friday",
      opens: "00:00",
      closes: "00:00",
      validFrom: "2026-07-03",
      validThrough: "2026-07-03",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "Thursday",
      opens: "08:00",
      closes: "13:00",
      validFrom: "2026-08-27",
      validThrough: "2026-08-27",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "Friday",
      opens: "00:00",
      closes: "00:00",
      validFrom: "2026-09-04",
      validThrough: "2026-09-04",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "Wednesday",
      opens: "08:00",
      closes: "13:00",
      validFrom: "2026-11-25",
      validThrough: "2026-11-25",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "Thursday",
      opens: "00:00",
      closes: "00:00",
      validFrom: "2026-11-26",
      validThrough: "2026-11-26",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "Friday",
      opens: "00:00",
      closes: "00:00",
      validFrom: "2026-11-27",
      validThrough: "2026-11-27",
    },
    {
      "@type": "OpeningHoursSpecification",
      validFrom: "2026-12-18",
      validThrough: "2026-12-18",
      opens: "08:00",
      closes: "13:00",
    },
    {
      "@type": "OpeningHoursSpecification",
      validFrom: "2026-12-21",
      validThrough: "2026-12-21",
      opens: "08:00",
      closes: "17:00",
    },
    {
      "@type": "OpeningHoursSpecification",
      validFrom: "2026-12-22",
      validThrough: "2027-01-03",
      opens: "00:00",
      closes: "00:00",
    },
  ],
  phone: "(650) 326-6319",
  email: "chrisbwongdds@gmail.com",
  socialMedia: {
    facebook: "https://facebook.com/drwongdental",
    twitter: "https://twitter.com/drwongdental",
    instagram: "https://www.instagram.com/dr_wong_paloalto/",
    linkedin: "https://linkedin.com/in/drchristopherwong",
  },
} as const;

export type OfficeInfo = typeof officeInfo;

const OFFICE_TIME_ZONE = "America/Los_Angeles";

/**
 * Today's calendar date in the office's timezone, as a lexicographically
 * comparable `YYYY-MM-DD` string. Computing it in a fixed timezone means the
 * server and the visitor's browser agree on the same day (the same convention
 * `OpenNowStatus` and `specialOpeningHoursSpecification` already use).
 */
export function getOfficeTodayISO(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: OFFICE_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

const WEEKDAY_KEYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

export type OfficeDay = {
  /** Office-local ISO date (YYYY-MM-DD). */
  date: string;
  weekday: (typeof WEEKDAY_KEYS)[number];
  /** "Closed" or "8:00 AM - 5:00 PM", special dates included. */
  hours: string;
  closed: boolean;
  /** True when a special date replaces the regular weekly hours. */
  special: boolean;
  /** During a special closure: the next open day, e.g. "Mon, Jan 4". */
  reopens?: string;
};

function formatClockLabel(value: string): string {
  const [hours, minutes] = value.split(":").map(Number);
  return `${hours % 12 === 0 ? 12 : hours % 12}:${String(minutes).padStart(2, "0")} ${hours >= 12 ? "PM" : "AM"}`;
}

function officeHoursOn(date: string): Pick<OfficeDay, "date" | "weekday" | "hours" | "closed" | "special"> {
  const weekday = WEEKDAY_KEYS[parseEntryDate(date).getUTCDay()];
  const override = officeInfo.specialOpeningHoursSpecification.find(
    (entry) => entry.validFrom <= date && date <= entry.validThrough,
  );
  const hours = !override
    ? officeInfo.hours[weekday]
    : (override.opens as string) === override.closes
      ? "Closed"
      : `${formatClockLabel(override.opens)} - ${formatClockLabel(override.closes)}`;
  return {
    date,
    weekday,
    hours,
    closed: hours === "Closed",
    special: Boolean(override) && (hours === "Closed" || hours !== officeInfo.hours[weekday]),
  };
}

/**
 * The office's hours for one calendar day. Anything that says "today" must use
 * this rather than `officeInfo.hours`, which ignores holiday closures.
 */
export function getOfficeDay(now: Date = new Date()): OfficeDay {
  const today = officeHoursOn(getOfficeTodayISO(now));
  if (!today.closed || !today.special) return today;

  const cursor = parseEntryDate(today.date);
  for (let i = 0; i < 31; i += 1) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    const next = officeHoursOn(cursor.toISOString().slice(0, 10));
    if (!next.closed) {
      const reopens = new Intl.DateTimeFormat("en-US", {
        timeZone: "UTC",
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(cursor);
      return { ...today, reopens };
    }
  }
  return today;
}

export type HolidayHoursStatus = "closed" | "varies" | "regular";

export type HolidayHoursEntry = {
  /** Office-local ISO date (YYYY-MM-DD); the source of truth for filtering. */
  date: string;
  through?: string;
  announceFrom?: string;
  /** Display label, e.g. "Fri, Jun 19". */
  day: string;
  hours: string;
  status: HolidayHoursStatus;
  badge?: string;
};

/**
 * Source of truth for the temporary-hours notice. Entries are kept here in
 * full (including past dates); the visible copy is produced by
 * `resolveHolidayHours`, which prunes anything before "today". As each date
 * passes the notice updates itself with no code change — and once every entry
 * is in the past the notice disappears entirely.
 */
export const holidayHours = {
  active: true,
  id: "office-hours-winter-2026",
  footerNote:
    "Regular weekly hours apply outside these temporary schedule changes.",
  cta: {
    label: "Call to confirm availability",
    href: `tel:${officeInfo.phoneE164}`,
  },
  entries: [
    {
      date: "2026-06-19",
      day: "Fri, Jun 19",
      hours: "Closed",
      status: "closed",
      badge: "Juneteenth",
    },
    {
      date: "2026-06-24",
      day: "Wed, Jun 24",
      hours: "8:00 AM - 3:00 PM",
      status: "varies",
      badge: "Limited hours",
    },
    {
      date: "2026-06-25",
      day: "Thu, Jun 25",
      hours: "8:00 AM - 3:00 PM",
      status: "varies",
      badge: "Limited hours",
    },
    {
      date: "2026-06-26",
      day: "Fri, Jun 26",
      hours: "8:00 AM - 1:00 PM",
      status: "varies",
      badge: "Limited hours",
    },
    {
      date: "2026-07-03",
      day: "Fri, Jul 3",
      hours: "Closed",
      status: "closed",
      badge: "July Fourth holiday",
    },
    {
      date: "2026-08-27",
      day: "Thu, Aug 27",
      hours: "8:00 AM - 1:00 PM",
      status: "varies",
      badge: "Limited hours",
    },
    {
      date: "2026-09-04",
      day: "Fri, Sep 4",
      hours: "Closed",
      status: "closed",
    },
    {
      date: "2026-11-25",
      day: "Wed, Nov 25",
      hours: "8:00 AM - 1:00 PM",
      status: "varies",
      badge: "Thanksgiving week",
    },
    {
      date: "2026-11-26",
      day: "Thu, Nov 26",
      hours: "Closed",
      status: "closed",
      badge: "Thanksgiving",
    },
    {
      date: "2026-11-27",
      day: "Fri, Nov 27",
      hours: "Closed",
      status: "closed",
      badge: "Thanksgiving holiday",
    },
    {
      announceFrom: "2026-12-01",
      date: "2026-12-18",
      day: "Fri, Dec 18",
      hours: "8:00 AM - 1:00 PM",
      status: "varies",
    },
    {
      announceFrom: "2026-12-01",
      date: "2026-12-21",
      day: "Mon, Dec 21",
      hours: "8:00 AM - 5:00 PM",
      status: "regular",
    },
    {
      announceFrom: "2026-12-01",
      date: "2026-12-22",
      through: "2027-01-03",
      day: "Tue, Dec 22 – Sun, Jan 3",
      hours: "Closed",
      status: "closed",
      badge: "Reopens Monday, January 4",
    },
  ],
} as const;

export type ResolvedHolidayHours = {
  active: true;
  id: string;
  entries: HolidayHoursEntry[];
  /** e.g. "June 24 – July 3, 2026". */
  dateRange: string;
  /** Headline, e.g. "Temporary Hours: June 24 – July 3, 2026". */
  title: string;
  /** Generic, never-stale intro for the detailed card. */
  description: string;
  /** Dated one-liner for inline mentions. */
  shortNotice: string;
  /** Banner summary line. */
  summary: string;
  footerNote: string;
  cta: { label: string; href: string };
  hasClosed: boolean;
  hasVaries: boolean;
};

/** Parse a date-only ISO string without timezone drift. */
function parseEntryDate(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, (month ?? 1) - 1, day ?? 1));
}

function formatMonthDay(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "long",
    day: "numeric",
  }).format(parseEntryDate(iso));
}

function joinDayLabels(labels: string[]): string {
  if (labels.length <= 1) return labels[0] ?? "";
  if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
  return `${labels.slice(0, -1).join(", ")}, and ${labels[labels.length - 1]}`;
}

/**
 * Build the visible notice for a given day. Pass `null` (the pre-hydration
 * state used by `useHolidayHours`) to keep every entry so server HTML and the
 * first client render match. With a real `today`, entries before it are
 * dropped; returns `null` when the notice is inactive or nothing is upcoming.
 */
export function resolveHolidayHours(
  today: string | null = getOfficeTodayISO(),
): ResolvedHolidayHours | null {
  if (!holidayHours.active) return null;

  const allEntries = holidayHours.entries as readonly HolidayHoursEntry[];
  const entries = (
    today === null
      ? [...allEntries]
      : allEntries.filter((entry) =>
          (entry.through ?? entry.date) >= today && (!entry.announceFrom || entry.announceFrom <= today)
        )
  ).map((entry) => ({ ...entry }));

  if (entries.length === 0) return null;

  const closed = entries.filter((entry) => entry.status === "closed");
  const limited = entries.filter((entry) => entry.status === "varies");
  const hasClosed = closed.length > 0;
  const hasVaries = limited.length > 0;

  const firstDate = entries[0].date;
  const lastEntry = entries[entries.length - 1];
  const lastDate = lastEntry.through ?? lastEntry.date;
  const firstYear = firstDate.slice(0, 4);
  const year = lastDate.slice(0, 4);
  const dateRange =
    firstDate === lastDate
      ? `${formatMonthDay(firstDate)}, ${year}`
      : `${formatMonthDay(firstDate)}${firstYear === year ? "" : `, ${firstYear}`} – ${formatMonthDay(lastDate)}, ${year}`;

  const openDates = entries.filter((entry) => entry.status !== "closed");
  const openNotice = openDates.map((entry) => `${entry.day} (${entry.hours})`).join(" and ");
  const reopening = closed.find((entry) => entry.through)?.badge;
  const shortNotice = [
    openNotice ? `Open ${openNotice}.` : "",
    hasClosed ? `Closed ${joinDayLabels(closed.map((entry) => entry.day))}.` : "",
    reopening ? `${reopening}.` : "",
  ].filter(Boolean).join(" ");

  const description = `Our office hours are temporarily different on the dates below.${
    hasClosed ? " The office is fully closed on the highlighted holiday dates." : ""
  } Please call to confirm availability before visiting or to request an appointment.`;

  return {
    active: true,
    id: holidayHours.id,
    entries,
    dateRange,
    title: `Temporary Hours: ${dateRange}`,
    description,
    shortNotice,
    summary: shortNotice,
    footerNote: holidayHours.footerNote,
    cta: { ...holidayHours.cta },
    hasClosed,
    hasVaries,
  };
}
