import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Link text with a trailing arrow that stays attached to the last word, so a
 * label that wraps never leaves the arrow floating at the far edge.
 */
export function ArrowLabel({
  children,
  iconClassName,
}: {
  readonly children: string;
  readonly iconClassName?: string;
}) {
  const cut = children.lastIndexOf(" ") + 1;
  return (
    <>
      {children.slice(0, cut)}
      <span className="whitespace-nowrap">
        {children.slice(cut)}
        <ArrowRight className={cn("ml-1.5 inline h-4 w-4", iconClassName)} aria-hidden="true" />
      </span>
    </>
  );
}

export default ArrowLabel;
