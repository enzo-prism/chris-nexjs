import { Fragment, type ReactNode } from "react";

import { officeInfo } from "@/lib/data";

// A US phone number, or an opening-to-closing clock range.
const UNBREAKABLE =
  /(\(\d{3}\) \d{3}-\d{4}|\d{1,2}:\d{2} [AP]M ?[-–] ?\d{1,2}:\d{2} [AP]M)/;

/**
 * Render copy so phone numbers and hour ranges never split across two lines.
 * The office number becomes a call link: the page turns off iOS's own number
 * detection, so plain text would no longer be tappable. Don't use this inside
 * a link or a <summary>.
 */
export function keepTogether(text: string): ReactNode {
  // One capture group: odd entries are the matches.
  return text.split(UNBREAKABLE).map((part, i) => {
    if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
    if (part === officeInfo.phone) {
      return (
        <a key={i} href={`tel:${officeInfo.phoneE164}`} className="link-rooted whitespace-nowrap">
          {part}
        </a>
      );
    }
    return (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    );
  });
}
