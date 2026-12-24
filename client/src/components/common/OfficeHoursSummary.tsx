"use client";

import { Fragment } from "react";

import { officeInfo } from "@/lib/data";
import { useHolidayNotice } from "@/components/patients/useHolidayNotice";
import { cn } from "@/lib/utils";

type OfficeHoursSummaryProps = {
  variant?: "stacked" | "grid" | "inline";
  className?: string;
  hoursClassName?: string;
  noteClassName?: string;
};

const regularHours = [
  { label: "Monday, Tuesday, Thursday", shortLabel: "Mon, Tue, Thu", value: officeInfo.hours.monday },
  { label: "Wednesday", shortLabel: "Wed", value: officeInfo.hours.wednesday },
  { label: "Friday", shortLabel: "Fri", value: officeInfo.hours.friday },
  { label: "Saturday - Sunday", shortLabel: "Sat-Sun", value: officeInfo.hours.saturday },
] as const;

const OfficeHoursSummary = ({
  variant = "stacked",
  className,
  hoursClassName,
  noteClassName,
}: OfficeHoursSummaryProps) => {
  // Post-mount only (see useHolidayNotice): avoids a hydration mismatch.
  const holiday = useHolidayNotice();
  const temporaryNotice = holiday ? (
    <p
      className={cn(
        "text-xs leading-relaxed",
        variant === "inline" ? "mt-1" : "mt-3",
        noteClassName,
      )}
    >
      <span className="font-semibold">Temporary update:</span>{" "}
      {holiday.shortNotice}
    </p>
  ) : null;

  if (variant === "grid") {
    return (
      <div className={cn("space-y-3", className)}>
        <div className={cn("grid grid-cols-2 gap-x-3 gap-y-2", hoursClassName)}>
          {regularHours.map((item) => (
            <div key={item.label} className="contents">
              <div className="font-medium">{item.label}</div>
              <div className="whitespace-nowrap">{item.value}</div>
            </div>
          ))}
        </div>
        {temporaryNotice}
      </div>
    );
  }

  if (variant === "inline") {
    return (
      <div className={cn("space-y-1", className)}>
        {/* Each day hangs its dot in the gap to its left, and the clipped edge
            hides the dot when that day starts a new line. */}
        <p className={cn("overflow-hidden leading-relaxed", hoursClassName)}>
          <span className="-ml-3.5 flex flex-wrap">
            <span className="pl-3.5">Regular hours:</span>{" "}
            {regularHours.map((item, index) => (
              <Fragment key={item.label}>
                <span
                  className={cn(
                    "relative",
                    index === 0
                      ? "pl-3.5 -ml-2"
                      : "pl-3.5 before:absolute before:left-1.5 before:content-['·']",
                  )}
                >
                  {item.shortLabel}: <span className="whitespace-nowrap">{item.value}</span>
                </span>{" "}
              </Fragment>
            ))}
          </span>
        </p>
        {temporaryNotice}
      </div>
    );
  }

  return (
    <div className={cn("space-y-1", className)}>
      <div className={cn("leading-relaxed", hoursClassName)}>
        {regularHours.map((item) => (
          <div key={item.label}>
            {item.shortLabel}: <span className="whitespace-nowrap">{item.value}</span>
          </div>
        ))}
      </div>
      {temporaryNotice}
    </div>
  );
};

export default OfficeHoursSummary;
