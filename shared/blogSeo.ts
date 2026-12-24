import { stripMarkdownToPlainText } from "./blog";

type BlogSeoOverride = {
  pageTitle?: string;
  description: string;
};

type BlogSeoInput = {
  slug: string;
  title: string;
  content: string;
};

const BLOG_SEO_OVERRIDES: Record<string, BlogSeoOverride> = {
  "teeth-whitening-sensitivity-what-helps": {
    pageTitle: "Sensitive Teeth After Whitening? What Helps",
    description:
      "Find out why teeth can hurt after whitening, when to pause, what to ask about tray wear and when one painful tooth needs a dental exam.",
  },
  "zoom-vs-take-home-whitening-palo-alto": {
    pageTitle: "ZOOM! vs. Take-Home Whitening in Palo Alto",
    description:
      "Compare a 90-minute ZOOM! visit with custom whitening trays at home. See how sensitivity, existing dental work and timing affect your choice.",
  },
  "cosmetic-bonding-vs-veneer-for-one-chipped-front-tooth-palo-alto": {
    pageTitle: "Bonding vs. a Veneer for One Chipped Front Tooth",
    description:
      "Is bonding enough for a chipped front tooth? Compare enamel changes, repairs and what Dr. Wong checks about your bite before recommending a veneer.",
  },
  "emergency-dental-care-palo-alto": {
    pageTitle: "What Counts as a Dental Emergency? A Palo Alto Guide",
    description:
      "Learn which symptoms need urgent dental care, what to do for pain, swelling, broken teeth, or a knocked-out tooth, and when Palo Alto patients should call.",
  },
  "custom-sports-mouthguard-palo-alto": {
    description:
      "Learn when kids need a custom sports mouthguard, how it compares with store-bought options, and why Palo Alto families may want one before spring sports.",
  },
  "are-dental-sealants-worth-it-for-kids-palo-alto": {
    description:
      "Wondering if dental sealants are worth it for your child? Learn how sealants help prevent cavities, when kids should get them, and what Palo Alto parents should expect.",
  },
  "night-guard-teeth-grinding-palo-alto": {
    description:
      "Waking up with jaw tension, headaches, or worn teeth? Learn when a custom night guard may help protect your smile and when Palo Alto patients should get checked.",
  },
  "why-is-my-tooth-sensitive-to-cold-palo-alto": {
    description:
      "Learn common reasons a tooth feels sensitive to cold, how to tell when it may be a cavity or crack, and when to see a Palo Alto dentist for relief.",
  },
  "bleeding-gums-when-flossing-palo-alto": {
    description:
      "Wondering why your gums bleed when you floss? Learn the common causes, what is normal, and when to book a visit with Dr. Christopher B. Wong in Palo Alto.",
  },
  "dental-implants-vs-bridge-palo-alto": {
    description:
      "Comparing dental implants and dental bridges for people in Palo Alto. Learn the pros, timeline, costs, and what to expect so you can choose the right long-term tooth replacement for your smile.",
  },
  "seasonal-allergies-oral-health-palo-alto": {
    description:
      "Seasonal allergies can lead to dry mouth, sinus-related tooth pain, bad breath, and irritated gums. Learn what Palo Alto patients can do and when to see Dr. Christopher B. Wong.",
  },
  "crown-fell-off-palo-alto": {
    description:
      "If your dental crown feels loose or falls off, quick steps can protect the tooth until you are seen. Learn what to do, what to avoid, and when to call the Palo Alto office.",
  },
  "lost-retainer-palo-alto": {
    description:
      "Lost your retainer? Learn what Palo Alto patients should do right away, how fast teeth can shift, and when to call Dr. Christopher B. Wong for a replacement.",
  },
  "food-gets-stuck-between-teeth-palo-alto": {
    description:
      "Food getting stuck between your teeth in Palo Alto can point to a cavity, worn filling, gum recession, or bite issue. Learn what causes it and when to book a dental visit.",
  },
};

const BRAND_SUFFIX = " | Dr. Wong";
const BRANDED_TITLE_LIMIT = 65;
const DESCRIPTION_TARGET_LENGTH = 160;
const DESCRIPTION_MIN_LENGTH = 100;

function getNaturalPageTitle(editorialTitle: string): string {
  const titleWithBrand = `${editorialTitle}${BRAND_SUFFIX}`;
  if (titleWithBrand.length <= BRANDED_TITLE_LIMIT) return titleWithBrand;

  // Many editorial headlines use a complete question followed by a longer
  // explanatory deck. The question is a deliberate, human-written boundary,
  // so it can serve as a concise page title without cutting a phrase midway.
  const questionEnd = editorialTitle.indexOf("?");
  if (questionEnd >= 34) {
    const questionTitle = editorialTitle.slice(0, questionEnd + 1).trim();
    const brandedQuestionTitle = `${questionTitle}${BRAND_SUFFIX}`;
    return brandedQuestionTitle.length <= BRANDED_TITLE_LIMIT
      ? brandedQuestionTitle
      : questionTitle;
  }

  return editorialTitle;
}

function getNaturalLeadDescription(content: string): string {
  const leadParagraph = content
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => stripMarkdownToPlainText(paragraph))
    .find((paragraph) => paragraph.length >= 40);
  const normalized = leadParagraph ?? stripMarkdownToPlainText(content);

  if (!normalized) return "";
  if (normalized.length <= DESCRIPTION_TARGET_LENGTH) return normalized;

  const sentences = normalized.match(/[^.!?]+[.!?]+(?:[\"'’”)}\]]+)?/g) ?? [];
  let description = "";

  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;

    const candidate = description ? `${description} ${sentence}` : sentence;
    if (
      description &&
      candidate.length > DESCRIPTION_TARGET_LENGTH &&
      description.length >= DESCRIPTION_MIN_LENGTH
    ) {
      break;
    }

    // Keep the first sentence whole even when it is longer than the display
    // target. Search engines may choose their own snippet, but our source
    // description should never end in a mechanically cut word or thought.
    description = candidate;
    if (description.length >= DESCRIPTION_MIN_LENGTH) break;
  }

  return description || normalized;
}

export function getBlogSeoMetadata(post?: BlogSeoInput | null): {
  title: string;
  description: string;
} | null {
  if (!post) return null;

  const override = BLOG_SEO_OVERRIDES[post.slug];
  const editorialTitle = override?.pageTitle ?? post.title;

  return {
    title: getNaturalPageTitle(editorialTitle),
    description: override?.description ?? getNaturalLeadDescription(post.content),
  };
}
