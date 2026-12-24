"use client";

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
        <p className={cn("leading-relaxed", hoursClassName)}>
          Regular hours:{" "}
          {regularHours.map((item, index) => (
            // inline-block: a day and its hours move to the next line together.
            <span key={item.label} className="mr-1.5 inline-block">
              {item.shortLabel}: <span className="whitespace-nowrap">{item.value}</span>
              {index < regularHours.length - 1 ? " ·" : null}
            </span>
          ))}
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
