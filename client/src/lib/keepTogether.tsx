import { Fragment, type ReactNode } from "react";

// A US phone number, or an opening-to-closing clock range.
const UNBREAKABLE =
  /(\(\d{3}\) \d{3}-\d{4}|\d{1,2}:\d{2} [AP]M ?[-–] ?\d{1,2}:\d{2} [AP]M)/;

/** Render copy so phone numbers and hour ranges never split across two lines. */
export function keepTogether(text: string): ReactNode {
  // One capture group: odd entries are the matches.
  return text.split(UNBREAKABLE).map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}
