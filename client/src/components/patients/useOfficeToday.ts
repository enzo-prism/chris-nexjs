"use client";

import { useEffect, useState } from "react";
import { getOfficeDay, type OfficeDay } from "@shared/officeInfo";

/**
 * Today's hours at the office, holiday closures included. `null` until mount:
 * pages are prerendered, so "today" on the server is the build day (same rule
 * as `useHolidayNotice`).
 */
export function useOfficeToday(): OfficeDay | null {
  const [today, setToday] = useState<OfficeDay | null>(null);

  useEffect(() => {
    setToday(getOfficeDay());
  }, []);

  return today;
}

export default useOfficeToday;
