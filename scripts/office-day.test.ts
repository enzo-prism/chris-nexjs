import assert from "node:assert/strict";
import { test } from "node:test";

import { getOfficeDay } from "../shared/officeInfo";

// Noon Pacific, so the office-local date is unambiguous.
const at = (date: string): Date => new Date(`${date}T20:00:00Z`);

test("a regular weekday uses the weekly hours", () => {
  const day = getOfficeDay(at("2026-12-16"));
  assert.equal(day.weekday, "wednesday");
  assert.equal(day.hours, "8:00 AM - 3:00 PM");
  assert.equal(day.closed, false);
  assert.equal(day.special, false);
  assert.equal(day.reopens, undefined);
});

test("a short holiday day replaces the weekly hours", () => {
  const day = getOfficeDay(at("2026-12-18"));
  assert.equal(day.hours, "8:00 AM - 1:00 PM");
  assert.equal(day.closed, false);
  assert.equal(day.special, true);
});

test("a holiday closure says closed and names the next open day", () => {
  for (const date of ["2026-12-22", "2026-12-24", "2027-01-01", "2027-01-03"]) {
    const day = getOfficeDay(at(date));
    assert.equal(day.closed, true, date);
    assert.equal(day.reopens, "Mon, Jan 4", date);
  }
  assert.equal(getOfficeDay(at("2027-01-04")).closed, false);
});

test("an ordinary weekend is closed without a reopening note", () => {
  const day = getOfficeDay(at("2026-12-12"));
  assert.equal(day.closed, true);
  assert.equal(day.reopens, undefined);
});

test("the office day follows Palo Alto time, not UTC", () => {
  // 11 PM Pacific on Dec 21 is already Dec 22 in UTC.
  assert.equal(getOfficeDay(new Date("2026-12-22T07:00:00Z")).date, "2026-12-21");
});
