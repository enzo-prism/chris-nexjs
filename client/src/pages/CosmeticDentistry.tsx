import Link from "next/link";
import { officeInfo } from "@/lib/data";
import FAQSection from "@/components/common/FAQSection";
import { CtaBand } from "@/components/ds/CtaBand";
import { PageHero } from "@/components/ds/PageHero";
import { Section } from "@/components/ds/Section";
import { SectionHeading } from "@/components/ds/SectionHeading";
import StructuredData from "@/components/seo/StructuredData";
import { ServicePhoto } from "@/components/services/ServicePhoto";
import { SpokeCards, type Spoke } from "@/components/services-hub/ServiceBlocks";
import {
  buildBreadcrumbSchema,
  buildFAQSchema,
  buildServiceSchema,
  type FAQEntry,
  type StructuredDataNode,
} from "@/lib/structuredData";
import { seoByPath } from "@shared/seo";

const PATH = "/cosmetic-dentistry";
const HERO_IMAGE = "/images/redesign/dr-wong-reception-conversation.webp";
const crumbs = [
  { name: "Home", path: "/" },
  { name: "Services", path: "/services" },
  { name: "Cosmetic dentistry", path: PATH },
];

const options: readonly Spoke[] = [
  {
    title: "Teeth whitening",
    icon: "whitening",
    tag: "Color",
    body: "If you like the shape of your teeth but want a lighter shade, compare one in-office ZOOM! visit with gradual whitening in custom trays. Mention any sensitivity or front crowns before you start.",
    href: "/teeth-whitening-palo-alto",
    linkLabel: "Compare in-office and take-home whitening",
  },
  {
    title: "Dental bonding",
    icon: "filling",
    tag: "One small chip",
    body: "For a chipped corner, ask whether Dr. Wong can build up just the missing edge with tooth-colored resin. Ask how the repair will meet the opposite tooth when you bite.",
    href: "/blog/cosmetic-bonding-vs-veneer-for-one-chipped-front-tooth-palo-alto",
    linkLabel: "Compare bonding and a veneer for one tooth",
  },
  {
    title: "Invisalign clear aligners",
    icon: "aligner",
    tag: "Spacing or crowding",
    body: "If a tooth looks uneven because it sits behind its neighbor, moving it may be enough. A digital scan and bite exam help Dr. Wong explain the timeline, checkups and retainers.",
    href: "/invisalign",
    linkLabel: "Explore Invisalign and consultation costs",
  },
  {
    title: "Dental veneers",
    icon: "veneer",
    tag: "Shape and shade",
    body: "A veneer covers the front of a tooth. Compare composite and porcelain, ask how much enamel each option would remove and discuss what replacing a veneer would involve.",
    href: "/dental-veneers",
    linkLabel: "Compare veneer materials and visits",
  },
];

const questions: FAQEntry[] = [
  {
    question: "Can I change just one front tooth?",
    answer: "Yes, you can ask about treating a single tooth. Bring a photo that shows what bothers you. Dr. Wong can check the tooth and your bite, then discuss how a repair would match the teeth beside it.",
  },
  {
    question: "Will whitening change the color of a crown or veneer?",
    answer: "Whitening lightens natural teeth. Existing crowns, veneers and fillings keep their shade. If any show when you smile, ask how they might look beside lighter teeth before choosing a shade.",
  },
  {
    question: "How do I compare the cost of two plans?",
    answer: "Ask for a written estimate that lists the teeth involved and the fee for each step. For aligners, check whether refinements and retainers are included. For bonding or veneers, ask about future repairs and replacement. Coverage depends on your plan and the reason for treatment.",
  },
];

export default function CosmeticDentistry() {
  const schemas: StructuredDataNode[] = [
    buildServiceSchema({
      slug: PATH,
      name: "Cosmetic dentistry in Palo Alto",
      description: seoByPath[PATH].description,
      image: HERO_IMAGE,
      lastReviewed: null,
    }),
  ];
  const breadcrumb = buildBreadcrumbSchema(crumbs);
  const faq = buildFAQSchema(questions, PATH);
  if (breadcrumb) schemas.push(breadcrumb);
  if (faq) schemas.push(faq);

  return (
    <>
      <StructuredData data={schemas} />
      <PageHero
        crumbs={crumbs}
        eyebrow="Whitening, bonding, aligners and veneers"
        title={<>Cosmetic dentistry in <em>Palo Alto</em></>}
        lead={`What would you change about your smile? At ${officeInfo.address.line1}, Dr. Christopher B. Wong can help you compare ways to brighten a tooth, fix a chip or close a gap while preserving healthy enamel.`}
        scheduleHref="/schedule?intent=cosmetic&source=cosmetic-page#appointment"
        analyticsContext="cosmetic-hero"
        media={
          <ServicePhoto
            src={HERO_IMAGE}
            alt="Dr. Christopher B. Wong in conversation at the reception desk"
            aspect="aspect-[4/3] lg:aspect-[6/5]"
          />
        }
      >
        <a className="link-rooted mt-5 inline-flex min-h-11 items-center" href="#compare">
          Compare treatments by concern
        </a>
      </PageHero>
      <Section id="compare" tone="white" labelledBy="compare-title">
        <SectionHeading
          id="compare-title"
          eyebrow="Four options"
          title={<>What would you like to <em>change?</em></>}
          lead="Start with the detail you notice most. The same gap, for example, can come from the position of two teeth or the shape of their edges."
        />
        <SpokeCards items={options} columns={2} className="mt-8" />
        <p className="mt-7 max-w-3xl text-ink-soft">
          Are several edges getting shorter or flatter? Start with an{" "}
          <Link className="link-rooted" href="/restorative-dentistry#tooth-wear">exam for tooth wear and erosion</Link>
          {" "}to understand what’s changing before choosing a repair.
        </p>
      </Section>
      <Section tone="evergreen" labelledBy="case-title" innerClassName="grid gap-8 lg:grid-cols-2 lg:gap-16">
        <SectionHeading
          id="case-title"
          eyebrow="A Palo Alto patient story"
          title={<>Why this patient chose <em>bonding after aligners</em></>}
        />
        <div className="space-y-5 text-lg leading-8">
          <p>
            One patient wanted to straighten crowded teeth and close the small triangular gaps between her lower front teeth.
            After about a year of Invisalign, she had one whitening visit. Dr. Wong then used bonding to fill the remaining spaces.
          </p>
          <p>
            If you’re considering more than one treatment, ask what decisions can wait until you see the first change.
            Your own sequence and timing will depend on your exam.
          </p>
          <Link className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4" href="/patient-stories#invisalign-whitening-bonding-66yo">
            See the photos and treatment steps
          </Link>
        </div>
      </Section>
      <FAQSection title="Planning your visit" items={questions} />
      <Section tone="white" spacing="tight" labelledBy="visit-title" innerClassName="grid gap-5 lg:grid-cols-2 lg:gap-16">
        <SectionHeading id="visit-title" title="What to bring to your first visit" />
        <div className="prose-rooted space-y-4">
          <p>
            A photo of your own smile before a chip or change in color can be a useful starting point.
            Mention any previous dental work, sensitivity and dates you have in mind.
            Ask what can wait and which steps would permanently change a tooth.
          </p>
          <p>
            <Link href="/insurance" className="link-rooted">Check payment and PPO details</Link>
            {" "}or get <Link href="/contact" className="link-rooted">directions to the office</Link>.
          </p>
          <p className="text-sm">
            Read the American Dental Association’s guides to{" "}
            <a className="link-rooted" href="https://www.mouthhealthy.org/all-topics-a-z/teeth-whitening">whitening</a> and{" "}
            <a className="link-rooted" href="https://www.mouthhealthy.org/all-topics-a-z/veneers">veneers</a>.
          </p>
        </div>
      </Section>
      <CtaBand analyticsContext="cosmetic-cta" title="Talk through your options" lead="Request a visit or call with questions about the first exam. Our team will confirm your appointment time." />
    </>
  );
}
