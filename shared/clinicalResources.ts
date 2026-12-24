/** Primary patient resources, checked November 6 and December 19, 2026.
 * These are further reading, not evidence of a new clinical review by Dr. Wong.
 */
export type ClinicalResource = {
  readonly title: string;
  readonly publisher: string;
  readonly url: string;
};

export const clinicalResources = {
  emergencies: {
    title: "Dental emergencies",
    publisher: "American Dental Association · MouthHealthy",
    url: "https://www.mouthhealthy.org/all-topics-a-z/dental-emergencies",
  },
  veneers: {
    title: "Veneer materials, enamel preparation and grinding",
    publisher: "American Dental Association · MouthHealthy",
    url: "https://www.mouthhealthy.org/all-topics-a-z/veneers",
  },
  grinding: {
    title: "Teeth grinding and night guards",
    publisher: "American Dental Association · MouthHealthy",
    url: "https://www.mouthhealthy.org/all-topics-a-z/teeth-grinding",
  },
  erosion: {
    title: "Dental erosion",
    publisher: "American Dental Association",
    url: "https://www.ada.org/resources/ada-library/oral-health-topics/dental-erosion",
  },
  whitening: {
    title: "Whitening options and temporary sensitivity",
    publisher: "American Dental Association · MouthHealthy",
    url: "https://www.mouthhealthy.org/all-topics-a-z/teeth-whitening/",
  },
  bridges: {
    title: "How a dental bridge replaces missing teeth",
    publisher: "American Dental Association · MouthHealthy",
    url: "https://www.mouthhealthy.org/all-topics-a-z/bridges",
  },
  implants: {
    title: "Dental implants and the stages of treatment",
    publisher: "American Dental Association · MouthHealthy",
    url: "https://www.mouthhealthy.org/all-topics-a-z/implants",
  },
  invisalignProcess: {
    title: "How Invisalign treatment works",
    publisher: "Align Technology · Invisalign",
    url: "https://www.invisalign.com/how-it-works",
  },
  invisalignCost: {
    title: "How Invisalign fees and insurance coverage are determined",
    publisher: "Align Technology · Invisalign",
    url: "https://www.invisalign.com/invisalign-cost",
  },
} as const satisfies Readonly<Record<string, ClinicalResource>>;

type GuideAnswer = {
  readonly answer: string;
  readonly href: string;
  readonly link: string;
  readonly sources: readonly ClinicalResource[];
  readonly updated: string;
};

// An editorial update to a guide is separate from a clinician's review.
const guideAnswers: Readonly<Record<string, GuideAnswer | undefined>> = {
  "how-long-does-invisalign-take": {
    answer: "Many Invisalign plans take about 12–18 months of active treatment. Your bite, daily wear and any extra trays can change that estimate. Ask Dr. Wong which milestones your estimate covers and when you’ll switch to retainers.",
    href: "/invisalign#invisalign-process",
    link: "See the timeline from your first scan to retainers",
    sources: [clinicalResources.invisalignProcess],
    updated: "2026-12-19",
  },
  "zoom-vs-take-home-whitening-palo-alto": {
    answer: "At our Palo Alto office, a ZOOM! visit takes about 90 minutes. Custom trays let you whiten gradually at home. Tell Dr. Wong about past sensitivity and any front crowns or veneers before choosing a method.",
    href: "/teeth-whitening-palo-alto#whitening-options",
    link: "Compare the two whitening options at our office",
    sources: [clinicalResources.whitening],
    updated: "2026-12-19",
  },
  "teeth-whitening-sensitivity-what-helps": {
    answer: "Sensitivity after whitening is often temporary. Pause whitening and ask your dentist about the product, strength and timing before restarting. If the pain is sharp, stays in one tooth or lingers, get the tooth checked.",
    href: "/teeth-whitening-palo-alto#whitening-candidacy",
    link: "What Dr. Wong checks before whitening sensitive teeth",
    sources: [clinicalResources.whitening],
    updated: "2026-12-19",
  },
  "cosmetic-bonding-vs-veneer-for-one-chipped-front-tooth-palo-alto": {
    answer: "For a small chip, bonding can rebuild just the missing edge. A veneer covers the front of the tooth and may make sense when you also want to change its shape or color. Ask how much enamel each option would remove and why the edge chipped.",
    href: "/cosmetic-dentistry#compare",
    link: "Compare bonding, veneers, whitening and aligners",
    sources: [clinicalResources.veneers],
    updated: "2026-12-19",
  },
  "night-guard-teeth-grinding-palo-alto": {
    answer: "A night guard can protect teeth from grinding during sleep. Acid exposure can also wear down enamel. Bring your current guard and an older photo of your smile so Dr. Wong can check your bite and compare worn edges.",
    href: "/restorative-dentistry#tooth-wear",
    link: "How we evaluate grinding and dental erosion",
    sources: [clinicalResources.grinding, clinicalResources.erosion],
    updated: "2026-12-19",
  },
  "dental-implants-vs-bridge-palo-alto": {
    answer: "A traditional bridge uses neighboring teeth for support. An implant crown rests on a surgically placed post. When comparing costs, ask for both the surgical partner’s estimate and Dr. Wong’s restoration estimate so you can compare the complete plans.",
    href: "/dental-implants#implants-cost",
    link: "Check which implant fees to compare",
    sources: [clinicalResources.implants, clinicalResources.bridges],
    updated: "2026-12-19",
  },
};

export function answerForArticle(slug: string): GuideAnswer | undefined {
  return guideAnswers[slug];
}

const articleResources: Readonly<Record<string, readonly ClinicalResource[]>> = {
  "invisalign-attachments-and-refinements": [clinicalResources.invisalignProcess],
  "emergency-dental-care-palo-alto": [clinicalResources.emergencies],
  "cracked-tooth-emergency-dentist-palo-alto": [clinicalResources.emergencies],
  "what-to-do-if-your-child-knocks-out-a-permanent-tooth-palo-alto": [clinicalResources.emergencies],
  "dental-implant-after-extraction-palo-alto": [clinicalResources.implants],
};

export function resourcesForArticle(slug: string): readonly ClinicalResource[] {
  return answerForArticle(slug)?.sources ?? articleResources[slug] ?? [];
}

/** Actual editorial update (adding sources), separate from clinical review. */
export function articleUpdatedDate(slug: string, publishedDate: string): string {
  if (!resourcesForArticle(slug).length) return publishedDate;
  const updated = answerForArticle(slug)?.updated ?? "2026-11-06";
  const publishedTime = Date.parse(publishedDate);
  return Number.isFinite(publishedTime) && publishedTime <= Date.parse(updated)
    ? updated
    : publishedDate;
}
