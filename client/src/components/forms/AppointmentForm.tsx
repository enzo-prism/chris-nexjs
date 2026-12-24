"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { type Control, type FieldPath, useForm } from "react-hook-form";
import { z } from "zod";
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Mail,
  Pencil,
  Phone,
  PhoneCall,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import {
  trackAnalyticsEvent,
  trackGAEvent,
  trackLeadConversion,
} from "@/lib/analytics";
import { getLeadAttribution } from "@/lib/attribution";
import { officeInfo } from "@/lib/data";
import { HONEYPOT_FIELD } from "@shared/formspree";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  appointmentTypeOptions,
  contactPreferenceOptions,
  getAppointmentTypeForIntent,
  isValidSchedulePhone,
  preferredDayOptions,
  preferredTimeOptions,
  scheduleRequestV2Schema,
  type AppointmentType,
  type ScheduleRequestV2,
} from "@shared/scheduleRequest";
import { ANALYTICS_EVENTS, getAnalyticsPageContext } from "@shared/analytics";
import {
  DEFAULT_APPOINTMENT_LEAD_FORM_NAME,
  resolveAppointmentLeadEvent,
} from "@/lib/appointmentLead";
import {
  SCHEDULE_REQUEST_TIMEOUT_MS,
  ScheduleSubmitError,
  parseJsonBody,
  parseRetryAfterSeconds,
  planScheduleSubmitAnalytics,
  readScheduleRequestResult,
} from "@shared/scheduleRequestPolicy";
import { FeatureIcon } from "@/components/common/FeatureIcon";
import { revealFocused } from "@/lib/revealFocused";
import { cn } from "@/lib/utils";

const EMERGENCY_APPOINTMENT_TYPE = "Emergency Visit";

const isValidOptionalEmail = (value: string | undefined): boolean => {
  if (!value || value.trim().length === 0) {
    return true;
  }

  return z.string().email().safeParse(value.trim()).success;
};

const scheduleFormBaseSchema = z.object({
    isEmergency: z.boolean(),
    appointmentType: z
      .string()
      .min(1, "Please select an appointment type.")
      .refine(
        (value) =>
          appointmentTypeOptions.includes(
            value as (typeof appointmentTypeOptions)[number],
          ),
        { message: "Please select an appointment type." },
      ),
    schedulingMode: z.enum(["first_available", "choose_preferences"]),
    preferredDays: z.array(z.enum(preferredDayOptions)).max(3),
    preferredTime: z
      .string()
      .optional()
      .or(z.literal(""))
      .refine(
        (value) =>
          value === undefined ||
          value === "" ||
          preferredTimeOptions.includes(
            value as (typeof preferredTimeOptions)[number],
          ),
        { message: "Please select a preferred time." },
      ),
    firstName: z.string().trim().min(1, "First name is required.").max(40),
    lastName: z.string().trim().min(1, "Last name is required.").max(40),
    phone: z.string().trim().optional().or(z.literal("")),
    email: z.string().trim().optional().or(z.literal("")),
    contactPreference: z.enum(contactPreferenceOptions),
    insuranceProvider: z.string().trim().max(80).optional().or(z.literal("")),
    message: z.string().trim().max(300).optional().or(z.literal("")),
  });

const scheduleFormSchema = scheduleFormBaseSchema.superRefine((value, ctx) => {
    const phoneProvided = Boolean(value.phone?.trim());
    const emailProvided = Boolean(value.email?.trim());

    if (phoneProvided && !isValidSchedulePhone(value.phone ?? "")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Phone number must include 10 digits (or 11 digits starting with 1).",
        path: ["phone"],
      });
    }

    if (!isValidOptionalEmail(value.email)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please enter a valid email.",
        path: ["email"],
      });
    }

    if (value.contactPreference === "phone" && !phoneProvided) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Phone number is required if you want a call back.",
        path: ["phone"],
      });
    }

    if (value.contactPreference === "email" && !emailProvided) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Email is required if you want an email reply.",
        path: ["email"],
      });
    }

    if (value.schedulingMode !== "choose_preferences") {
      return;
    }

    if (!value.preferredDays || value.preferredDays.length < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pick at least one day.",
        path: ["preferredDays"],
      });
    }

    if (!value.preferredTime || value.preferredTime.length < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please select a preferred time.",
        path: ["preferredTime"],
      });
    }
  });

const visitNeedsSchema = scheduleFormBaseSchema.pick({
  appointmentType: true,
  schedulingMode: true,
});

const schedulingPreferenceSchema = scheduleFormBaseSchema
  .pick({
    schedulingMode: true,
    preferredDays: true,
    preferredTime: true,
  })
  .superRefine((value, ctx) => {
    if (value.schedulingMode !== "choose_preferences") return;
    if (!value.preferredDays || value.preferredDays.length < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pick at least one day.",
        path: ["preferredDays"],
      });
    }
    if (!value.preferredTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please select a preferred time.",
        path: ["preferredTime"],
      });
    }
  });

type ScheduleFormValues = z.infer<typeof scheduleFormSchema>;

type SubmitStatus = "idle" | "submitting" | "success" | "error";
type StepName = "visit_needs" | "scheduling_preferences" | "contact_details";
type StepConfig = {
  name: StepName;
  title: string;
  description: string;
  fields: FieldPath<ScheduleFormValues>[];
};
type FieldErrorSummary = {
  field: FieldPath<ScheduleFormValues>;
  message: string;
};
type ConfirmationDetails = {
  method: ScheduleFormValues["contactPreference"];
  destination: string;
};
type FormPresentation = "default" | "funnel";

const extractUtmParams = (url: string): Record<string, string> => {
  try {
    const parsed = new URL(url);
    const params = new URLSearchParams(parsed.search);
    const utmValues: Record<string, string> = {};

    [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
    ].forEach((key) => {
      const value = params.get(key);
      if (value) {
        utmValues[key] = value;
      }
    });

    return utmValues;
  } catch {
    return {};
  }
};

type AppointmentFormProps = {
  readonly className?: string;
  readonly presentation?: FormPresentation;
  /** Overrides generate_lead form_name. Schedule page keeps the default. */
  readonly leadFormName?: string;
  /** Prefills visit type when the form is embedded off /schedule. */
  readonly defaultAppointmentType?: AppointmentType;
  /** Wire `source` on the schedule-request payload. */
  readonly requestSource?: string;
  /** Ads landing: keep the preselected type visible and hide the rest. */
  readonly collapseAppointmentTypes?: boolean;
  readonly responseTime?: string | null;
  readonly reviewPreview?: boolean;
};

const visitNeedsFields: FieldPath<ScheduleFormValues>[] = [
  "appointmentType",
  "schedulingMode",
];

const preferenceFields: FieldPath<ScheduleFormValues>[] = [
  "preferredDays",
  "preferredTime",
];

const contactFields: FieldPath<ScheduleFormValues>[] = [
  "firstName",
  "lastName",
  "phone",
  "email",
  "contactPreference",
];

const schedulingModeDetails: Record<ScheduleFormValues["schedulingMode"], {
  title: string;
  description: string;
  icon: typeof Clock3;
}> = {
  first_available: {
    title: "Soonest available visit",
    description: "Let our team suggest the earliest opening.",
    icon: Clock3,
  },
  choose_preferences: {
    title: "Choose days and times",
    description: "Share the windows that fit you.",
    icon: CalendarDays,
  },
};

const contactPreferenceHints: Record<string, string> = {
  phone: "Call me to confirm",
  email: "Email me to confirm",
};

const getDeviceType = (): "mobile" | "tablet" | "desktop" | "unknown" => {
  if (typeof window === "undefined") {
    return "unknown";
  }

  if (!window.matchMedia("(min-width: 48rem)").matches) {
    return "mobile";
  }

  if (!window.matchMedia("(min-width: 64rem)").matches) {
    return "tablet";
  }

  return "desktop";
};

const getScheduleFailureReason = (error: unknown): string => {
  if (error instanceof ScheduleSubmitError && error.status === 429) {
    return "rate_limited";
  }

  if (!(error instanceof Error)) {
    return "unknown_error";
  }

  const message = error.message.toLowerCase();
  if (message.includes("phone") || message.includes("valid")) {
    return "validation_error";
  }
  if (
    error.name === "AbortError" ||
    message.includes("abort") ||
    message.includes("timeout") ||
    message.includes("fetch") ||
    message.includes("network")
  ) {
    return "network_error";
  }
  return "server_error";
};

const getScheduleErrorMessage = (error: unknown): string => {
  if (error instanceof ScheduleSubmitError && error.status === 429) {
    return error.message;
  }

  const reason = getScheduleFailureReason(error);
  if (reason === "network_error") {
    return "We couldn’t connect. Check your internet connection and try again.";
  }

  return "We couldn’t send your request. Your answers are still here—please try again.";
};

const formatPhoneInput = (value: string): string => {
  const rawDigits = value.replace(/\D/g, "");
  const digits = (
    rawDigits.length > 10 && rawDigits.startsWith("1")
      ? rawDigits.slice(1)
      : rawDigits
  ).slice(0, 10);
  if (digits.length === 0) {
    return "";
  }
  if (digits.length < 4) {
    return `(${digits}`;
  }
  if (digits.length < 7) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  }
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
};

const getChoiceCardClasses = (
  presentation: FormPresentation,
  selected: boolean,
  centered = false,
): string =>
  cn(
    presentation === "funnel"
      ? [
          "ui-focus-premium relative flex min-h-14 cursor-pointer rounded-[18px] border px-4 py-3.5 transition-[border-color,background-color,box-shadow,transform]",
          centered
            ? "flex-col items-start text-left sm:items-center sm:text-center"
            : "items-center justify-start text-left",
          selected
            ? "border-evergreen-600 bg-evergreen-50 shadow-soft"
            : "border-cream-300 bg-white hover:border-primary/30 hover:bg-primary/[0.02]",
        ]
      : [
          "ui-chip-interactive relative flex min-h-11 cursor-pointer px-4 py-3 text-sm font-medium focus-within:border-primary focus-within:shadow-[var(--ui-focus-shadow)]",
          centered ? "items-center justify-center text-center" : "items-center justify-start",
        ],
  );

const getFunnelInputClasses = (): string =>
  "h-12 rounded-xl border-cream-300 bg-cream-50 px-4 text-base md:text-[15px] text-ink placeholder:text-ink-muted/60 hover:border-primary/30 focus-visible:bg-white";

const getFunnelTextareaClasses = (): string =>
  "rounded-xl border-cream-300 bg-cream-50 px-4 py-3 text-base md:text-[15px] text-ink placeholder:text-ink-muted/60 hover:border-primary/30 focus-visible:bg-white";

type OptionalDetailsFieldsProps = {
  control: Control<ScheduleFormValues>;
  presentation: FormPresentation;
  remainingNotesCharacters: number;
  collapsible?: boolean;
};

const OptionalDetailsFields = ({
  control,
  presentation,
  remainingNotesCharacters,
  collapsible = false,
}: OptionalDetailsFieldsProps) => {
  const insuranceField = (
    <FormField
      control={control}
      name="insuranceProvider"
      render={({ field }) => (
        <FormItem>
          <FormLabel>
            Dental insurance provider <span className="font-normal text-ink-muted">(optional)</span>
          </FormLabel>
          <FormControl>
            <Input
              inputMode="text"
              autoComplete="organization"
              placeholder="Delta Dental, MetLife, Aetna..."
              maxLength={80}
              className={
                presentation === "funnel" ? getFunnelInputClasses() : "h-11"
              }
              {...field}
            />
          </FormControl>
          <FormDescription className="sr-only">Optional. The office can check your PPO benefits before treatment.</FormDescription>
          <p className="mt-1 flex items-start gap-1.5 text-xs leading-5 text-ink-muted">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-evergreen-600" aria-hidden="true" />
            <span>
              We&apos;re out-of-network with PPO plans, and many still pay a share.
              Add your plan and we&apos;ll check your benefits and explain your
              portion before any treatment.
            </span>
          </p>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  const notesField = (
    <FormField
      control={control}
      name="message"
      render={({ field }) => (
        <FormItem>
          <FormLabel>
            Scheduling note <span className="font-normal text-ink-muted">(optional)</span>
          </FormLabel>
          <FormControl>
            <Textarea
              placeholder="Share timing needs or a question for our scheduling team."
              maxLength={300}
              rows={4}
              className={
                presentation === "funnel" ? getFunnelTextareaClasses() : undefined
              }
              {...field}
              value={field.value ?? ""}
            />
          </FormControl>
          <FormDescription className="sr-only">Optional. Please keep sensitive medical details out of this message.</FormDescription>
          <p className="mt-1 text-xs leading-5 text-ink-muted">
            Please don&apos;t include medical history or other sensitive health
            details. Call us if you need to discuss care. {remainingNotesCharacters} characters left.
          </p>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  if (!collapsible) {
    return (
      <div className={cn(presentation === "funnel" ? "space-y-5" : "space-y-6")}>
        {insuranceField}
        {notesField}
      </div>
    );
  }

  // Insurance stays visible: out-of-network cost is the most common question
  // before a first visit, and the plan name lets the team verify benefits.
  return (
    <div className="space-y-5">
      {insuranceField}
      <details className="group rounded-2xl border border-dashed border-cream-400 bg-cream-50 open:bg-white">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 [&::-webkit-details-marker]:hidden">
          <span className="text-sm font-semibold text-ink">
            Add a scheduling note{" "}
            <span className="font-normal text-ink-muted">(optional)</span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted transition-transform group-open:rotate-90" aria-hidden="true" />
        </summary>
        <div className="border-t border-cream-300 px-5 py-5">{notesField}</div>
      </details>
    </div>
  );
};

export const APPOINTMENT_TYPE_OPTIONS_ID = "appointment-type-options";

type StepProps = {
  control: Control<ScheduleFormValues>;
  presentation: FormPresentation;
  collapseAppointmentTypes?: boolean;
};

const VisitNeedsStep = ({
  control,
  presentation,
  collapseAppointmentTypes = false,
}: StepProps) => {
  const [showAllTypes, setShowAllTypes] = useState(false);

  return (
    <div className={cn(presentation === "funnel" ? "space-y-7" : "space-y-6")}>
      <FormField
        control={control}
        name="appointmentType"
        render={({ field }) => {
          const collapsed = Boolean(collapseAppointmentTypes && field.value && !showAllTypes);
          const visibleOptions = collapsed
            ? appointmentTypeOptions.filter((option) => option === field.value)
            : appointmentTypeOptions;

          return (
          <FormItem>
            <FormLabel>Appointment type</FormLabel>
            <FormControl>
              <RadioGroup
                id={APPOINTMENT_TYPE_OPTIONS_ID}
                className={cn(presentation === "funnel" ? "grid gap-2.5" : "grid gap-2")}
                value={field.value}
                onValueChange={field.onChange}
                aria-label="Appointment type"
              >
                {visibleOptions.map((option) => {
                  const isSelected = field.value === option;
                  const isEmergencyOption = option === EMERGENCY_APPOINTMENT_TYPE;
                  return (
                    <label
                      key={option}
                      data-selected={isSelected ? "true" : "false"}
                      className={cn(
                        getChoiceCardClasses(presentation, isSelected),
                        presentation === "funnel" &&
                          isEmergencyOption &&
                          !isSelected &&
                          "border-rose-200 hover:border-rose-300 hover:bg-rose-50/40",
                        presentation === "funnel" &&
                          isEmergencyOption &&
                          isSelected &&
                          "border-rose-300 bg-rose-50",
                      )}
                    >
                      <RadioGroupItem
                        value={option}
                        id={`appointment-type-${option.replace(/\W+/g, "-").toLowerCase()}`}
                        className="sr-only"
                      />
                      <span
                        className={cn(
                          presentation === "funnel"
                            ? "text-sm font-semibold leading-6 text-ink"
                            : "text-sm font-medium",
                        )}
                      >
                        {option}
                      </span>
                      {presentation === "funnel" && isEmergencyOption ? (
                        <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-rose-700">
                          <PhoneCall className="h-3 w-3" aria-hidden="true" />
                          Urgent
                        </span>
                      ) : null}
                      {presentation === "funnel" && isSelected && !isEmergencyOption ? (
                        <CheckCircle2
                          className="ml-auto h-5 w-5 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                      ) : null}
                    </label>
                  );
                })}
              </RadioGroup>
            </FormControl>
            <FormDescription className="sr-only">Choose the type of visit you would like to request.</FormDescription>
            {presentation === "funnel" && field.value === EMERGENCY_APPOINTMENT_TYPE ? (
              <p className="mt-2 flex items-start gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-700">
                <PhoneCall className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  We&apos;ll prioritize the earliest opening. In severe pain or
                  bleeding?{" "}
                  <a
                    href={`tel:${officeInfo.phoneE164}`}
                    className="font-semibold underline underline-offset-2"
                  >
                    Call {officeInfo.phone}
                  </a>{" "}
                  now.
                </span>
              </p>
            ) : null}
            {collapseAppointmentTypes && field.value ? (
              <Button
                type="button"
                variant="ghost"
                className="mt-1 h-11 px-2 text-sm font-semibold text-evergreen-800"
                aria-expanded={showAllTypes}
                aria-controls={APPOINTMENT_TYPE_OPTIONS_ID}
                onClick={() => setShowAllTypes((open) => !open)}
              >
                {collapsed ? "Change visit type" : "Hide other visit types"}
              </Button>
            ) : null}
            <FormMessage />
          </FormItem>
          );
        }}
      />

      <FormField
        control={control}
        name="schedulingMode"
        render={({ field }) => (
          <FormItem>
            <FormLabel>How would you like to schedule?</FormLabel>
            <FormControl>
              <RadioGroup
                className={cn(
                  presentation === "funnel" ? "grid gap-2.5 sm:grid-cols-2" : "grid grid-cols-1 gap-2 sm:grid-cols-2",
                )}
                value={field.value}
                onValueChange={field.onChange}
                aria-label="Scheduling preference"
              >
                {(Object.entries(schedulingModeDetails) as Array<[
                  ScheduleFormValues["schedulingMode"],
                  (typeof schedulingModeDetails)[ScheduleFormValues["schedulingMode"]],
                ]>).map(([value, meta]) => {
                  const isSelected = field.value === value;
                  const Icon = meta.icon;
                  return (
                    <label
                      key={value}
                      data-selected={isSelected ? "true" : "false"}
                      className={getChoiceCardClasses(presentation, isSelected)}
                    >
                      <RadioGroupItem
                        value={value}
                        id={`scheduling-mode-${value}`}
                        className="sr-only"
                      />
                      {presentation === "funnel" ? (
                        <span className="flex min-w-0 flex-1 items-start gap-3 pr-6">
                          <FeatureIcon icon={Icon} size="sm" className="mt-0.5" />
                          <span>
                            <span className="block text-sm font-semibold leading-6 text-ink">
                              {meta.title}
                            </span>
                            <span className="mt-0.5 block text-xs leading-5 text-ink-muted">
                              {meta.description}
                            </span>
                          </span>
                        </span>
                      ) : (
                        <span>
                          {value === "first_available"
                            ? "Give me the first available opening"
                            : "I want to choose preferred days and times"}
                        </span>
                      )}
                      {presentation === "funnel" && isSelected ? (
                        <CheckCircle2
                          className="absolute right-3 top-3 h-5 w-5 text-primary"
                          aria-hidden="true"
                        />
                      ) : null}
                    </label>
                  );
                })}
              </RadioGroup>
            </FormControl>
            <FormDescription className="sr-only">Choose the earliest opening or share preferred days and times.</FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
};

const PreferenceStep = ({ control, presentation }: StepProps) => {
  return (
    <div className={cn(presentation === "funnel" ? "space-y-7" : "space-y-6")}>
      <FormField
        control={control}
        name="preferredDays"
        render={({ field }) => {
          const values: Array<(typeof preferredDayOptions)[number]> = field.value ?? [];
          return (
            <FormItem>
              <FormLabel>Preferred days (up to 3)</FormLabel>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {preferredDayOptions.map((day) => {
                  const checked = values.includes(day);
                  const isAtLimit = values.length >= 3 && !checked;
                  return (
                    <label
                      key={day}
                      htmlFor={`preferred-day-${day}`}
                      data-selected={checked ? "true" : "false"}
                      aria-disabled={isAtLimit}
                      className={cn(
                        getChoiceCardClasses(presentation, checked),
                        isAtLimit && "cursor-not-allowed opacity-45",
                      )}
                    >
                      <span className="text-sm font-semibold text-ink">{day}</span>
                      <Checkbox
                        id={`preferred-day-${day}`}
                        checked={checked}
                        disabled={isAtLimit}
                        onCheckedChange={(checkedValue) => {
                          const nextValues = checkedValue
                            ? [...new Set([...values, day])]
                            : values.filter((value) => value !== day);
                          field.onChange(nextValues);
                        }}
                        className="ml-auto h-5 w-5"
                      />
                    </label>
                  );
                })}
              </div>
              <p className="text-xs leading-5 text-ink-muted" aria-live="polite">
                {values.length === 3
                  ? "3 days selected. Unselect one to choose a different day."
                  : `${values.length} of 3 days selected.`}{" "}
                Wednesday visits end by 3:00 PM, Friday by 4:00 PM.
              </p>
              <FormMessage />
            </FormItem>
          );
        }}
      />

      <FormField
        control={control}
        name="preferredTime"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Preferred time of day</FormLabel>
            <FormControl>
              <RadioGroup
                className={cn(presentation === "funnel" ? "grid gap-2.5 sm:grid-cols-2" : "grid grid-cols-1 gap-2")}
                value={field.value}
                onValueChange={field.onChange}
                aria-label="Preferred time of day"
              >
                {preferredTimeOptions.map((option) => {
                  const isSelected = field.value === option;
                  return (
                    <label
                      key={option}
                      data-selected={isSelected ? "true" : "false"}
                      className={getChoiceCardClasses(presentation, isSelected)}
                    >
                      <RadioGroupItem
                        value={option}
                        id={`preferred-time-${option.replace(/\W+/g, "-").toLowerCase()}`}
                        className="sr-only"
                      />
                      <span className="text-sm font-semibold text-ink">{option}</span>
                      {presentation === "funnel" && isSelected ? (
                        <CheckCircle2
                          className="ml-auto h-5 w-5 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                      ) : null}
                    </label>
                  );
                })}
              </RadioGroup>
            </FormControl>
            <FormDescription className="sr-only">Choose the time of day that usually works best for you.</FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
};

type ContactStepProps = StepProps & {
  contactPreference: ScheduleFormValues["contactPreference"];
  remainingNotesCharacters: number;
};

const ContactStep = ({
  control,
  contactPreference,
  presentation,
  remainingNotesCharacters,
}: ContactStepProps) => {
  return (
    <div className={cn(presentation === "funnel" ? "space-y-6" : "space-y-6")}>
      <p className="rounded-xl bg-cream-100 px-4 py-3 text-sm leading-6 text-ink-soft">
        Choose the best way to reach you. Your preferred method is required,
        and the second option is only there if you want to add a backup.
      </p>
      <div
        className={cn(
          "grid md:grid-cols-2",
          presentation === "funnel" ? "gap-4" : "gap-4",
        )}
      >
        <FormField
          control={control}
          name="firstName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>First name</FormLabel>
              <FormControl>
                <Input
                  required
                  inputMode="text"
                  enterKeyHint="next"
                  autoComplete="given-name"
                  placeholder="Jane"
                  maxLength={40}
                  className={
                    presentation === "funnel" ? getFunnelInputClasses() : "h-11"
                  }
                  {...field}
                />
              </FormControl>
              <FormDescription className="sr-only">Enter your first name.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name="lastName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Last name</FormLabel>
              <FormControl>
                <Input
                  required
                  inputMode="text"
                  enterKeyHint="next"
                  autoComplete="family-name"
                  placeholder="Doe"
                  maxLength={40}
                  className={
                    presentation === "funnel" ? getFunnelInputClasses() : "h-11"
                  }
                  {...field}
                />
              </FormControl>
              <FormDescription className="sr-only">Enter your last name.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <div
        className={cn(
          "grid md:grid-cols-2",
          presentation === "funnel" ? "gap-4" : "gap-4",
        )}
      >
        <FormField
          control={control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Phone number</FormLabel>
              <FormControl>
                <Input
                  type="tel"
                  required={contactPreference === "phone"}
                  inputMode="tel"
                  enterKeyHint="next"
                  autoComplete="tel"
                  placeholder="(650) 555-1234"
                  className={
                    presentation === "funnel" ? getFunnelInputClasses() : "h-11"
                  }
                  {...field}
                  onChange={(event) =>
                    field.onChange(formatPhoneInput(event.target.value))
                  }
                />
              </FormControl>
              <FormDescription className="sr-only">Use a ten-digit US phone number. Required when phone is your preferred contact method.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  required={contactPreference === "email"}
                  inputMode="email"
                  enterKeyHint="done"
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="jane.doe@example.com"
                  className={
                    presentation === "funnel" ? getFunnelInputClasses() : "h-11"
                  }
                  {...field}
                />
              </FormControl>
              <FormDescription className="sr-only">Required when email is your preferred contact method.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <FormField
        control={control}
        name="contactPreference"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Best way to reach you</FormLabel>
            <FormControl>
              <RadioGroup
                className={cn(
                  presentation === "funnel" ? "grid grid-cols-2 gap-2.5" : "grid grid-cols-1 gap-2 sm:grid-cols-2",
                )}
                value={field.value}
                onValueChange={field.onChange}
                aria-label="Preferred contact method"
              >
                {contactPreferenceOptions.map((option) => {
                  const isSelected = field.value === option;
                  const Icon = option === "email" ? Mail : Phone;
                  return (
                    <label
                      key={option}
                      data-selected={isSelected ? "true" : "false"}
                      className={getChoiceCardClasses(presentation, isSelected, true)}
                    >
                      <RadioGroupItem
                        value={option}
                        id={`contact-preference-${option}`}
                        className="sr-only"
                      />
                      {presentation === "funnel" ? (
                        <>
                          {isSelected ? (
                            <CheckCircle2
                              className="absolute right-3 top-3 h-5 w-5 text-primary"
                              aria-hidden="true"
                            />
                          ) : null}
                          <FeatureIcon icon={Icon} size="sm" />
                          <span className="mt-2 block text-sm font-semibold capitalize leading-5 text-ink">
                            {option}
                          </span>
                          <span className="mt-0.5 block text-[11px] leading-4 text-ink-muted">
                            {contactPreferenceHints[option] ?? ""}
                          </span>
                        </>
                      ) : (
                        <span className="text-sm font-medium capitalize">{option}</span>
                      )}
                    </label>
                  );
                })}
              </RadioGroup>
            </FormControl>
            <FormDescription className="sr-only">Choose how the office should follow up about availability.</FormDescription>
            <p className="text-xs leading-5 text-ink-muted" aria-live="polite">
              {contactPreference === "phone"
                ? "Add an email only if you want a backup contact method."
                : "Add a phone number only if you want a backup contact method."}
            </p>
            <FormMessage />
          </FormItem>
        )}
      />

      <OptionalDetailsFields
        control={control}
        presentation={presentation}
        remainingNotesCharacters={remainingNotesCharacters}
        collapsible={presentation === "funnel"}
      />
    </div>
  );
};

const AppointmentForm = ({
  className = "",
  presentation = "default",
  leadFormName = DEFAULT_APPOINTMENT_LEAD_FORM_NAME,
  defaultAppointmentType,
  requestSource = "schedule_page_form_v2",
  collapseAppointmentTypes = false,
  responseTime = "within one business day",
  reviewPreview = false,
}: AppointmentFormProps) => {
  const searchParams = useSearchParams();
  const scheduleIntent = searchParams?.get("intent") ?? null;
  const initialAppointmentType =
    defaultAppointmentType ??
    (scheduleIntent ? getAppointmentTypeForIntent(scheduleIntent) : "");
  const [step, setStep] = useState<number>(1);
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [rateLimited, setRateLimited] = useState(false);
  const [previewConfirmation, setPreviewConfirmation] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [errorSummary, setErrorSummary] = useState<FieldErrorSummary[]>([]);
  const [confirmationDetails, setConfirmationDetails] =
    useState<ConfirmationDetails | null>(null);
  const hasTrackedStart = useRef(false);
  const hasTrackedView = useRef(false);
  const completionStateRef = useRef(false);
  const abandonmentTimersRef = useRef<number[]>([]);
  const lastStepViewRef = useRef("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const confirmationRef = useRef<HTMLDivElement>(null);
  const errorAlertRef = useRef<HTMLDivElement>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const shouldFocusHeadingRef = useRef(false);
  const pendingFocusFieldRef = useRef<FieldPath<ScheduleFormValues> | null>(null);
  const submitInFlightRef = useRef(false);
  const leadEmittedRef = useRef(false);
  const rateLimitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (status !== "success") return;
    const frame = window.requestAnimationFrame(() => {
      confirmationRef.current?.focus({ preventScroll: true });
      confirmationRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [status]);

  const stepTrackingRef = useRef<{ index: number; name: StepName }>({
    index: 1,
    name: "visit_needs",
  });

  const form = useForm<ScheduleFormValues>({
    resolver: zodResolver(scheduleFormSchema),
    defaultValues: {
      isEmergency: false,
      appointmentType: initialAppointmentType,
      schedulingMode: "first_available",
      preferredDays: [],
      preferredTime: "",
      firstName: "",
      lastName: "",
      phone: "",
      email: "",
      contactPreference: "phone",
      insuranceProvider: "",
      message: "",
    },
    mode: "onBlur",
    shouldFocusError: false,
  });

  const {
    control,
    clearErrors,
    getValues,
    getFieldState,
    setError,
    setFocus,
    setValue,
    handleSubmit,
    watch,
    formState: { isSubmitting },
    reset,
  } = form;

  const formValues = watch();

  // The step buttons set errors by hand, and react-hook-form only re-checks a
  // field on change after a real submit. Clear a field's error as soon as the
  // patient answers it, so "please select" never sits under a selected option.
  useEffect(() => {
    const subscription = watch((_values, { name }) => {
      if (name && getFieldState(name).error) {
        clearErrors(name);
      }
    });
    return () => subscription.unsubscribe();
  }, [watch, getFieldState, clearErrors]);
  const schedulingMode = formValues.schedulingMode;

  // Emergency is derived from the appointment type — one concept, one control.
  useEffect(() => {
    const shouldFlag = formValues.appointmentType === EMERGENCY_APPOINTMENT_TYPE;
    if (formValues.isEmergency !== shouldFlag) {
      setValue("isEmergency", shouldFlag);
    }
  }, [formValues.appointmentType, formValues.isEmergency, setValue]);

  const steps: StepConfig[] = useMemo(() => {
    const visit: StepConfig = {
      name: "visit_needs",
      title: "What do you need?",
      description: "Tell us the visit type and how you'd like to schedule.",
      fields: visitNeedsFields,
    };
    const when: StepConfig = {
      name: "scheduling_preferences",
      title: "When works for you?",
      description: "Share a few days and a time window that fit your schedule.",
      fields: preferenceFields,
    };
    const contact: StepConfig = {
      name: "contact_details",
      title: "How can we reach you?",
      description: "We'll only use this to confirm your visit.",
      fields: contactFields,
    };
    return schedulingMode === "choose_preferences"
      ? [visit, when, contact]
      : [visit, contact];
  }, [schedulingMode]);

  const totalSteps = steps.length;
  const activeStep = Math.min(step, totalSteps);
  const currentStep = steps[activeStep - 1];
  const isFinalStep = activeStep === totalSteps;
  const notesValue = formValues.message || "";
  const remainingNotesCharacters = Math.max(300 - notesValue.length, 0);

  const pageContext = useMemo(
    () =>
      getAnalyticsPageContext(
        typeof window !== "undefined" ? window.location.pathname : "/schedule",
      ),
    [],
  );

  const analyticsContext = useMemo(
    () => ({
      ...pageContext,
      device_type: getDeviceType(),
      scheduling_mode: formValues.schedulingMode,
      appointment_type: formValues.appointmentType || "unselected",
      is_emergency: formValues.isEmergency ? "true" : "false",
    }),
    [
      formValues.appointmentType,
      formValues.isEmergency,
      formValues.schedulingMode,
      pageContext,
    ],
  );

  useEffect(() => {
    if (step > totalSteps) {
      setStep(totalSteps);
    }
  }, [step, totalSteps]);

  useEffect(() => {
    if (!hasTrackedView.current) {
      hasTrackedView.current = true;
      trackGAEvent("schedule_view", {
        source: "schedule_page_form",
        ...analyticsContext,
      });
    }

  }, [analyticsContext]);

  useEffect(() => {
    const stepKey = `${activeStep}:${currentStep.name}:${totalSteps}`;
    if (lastStepViewRef.current === stepKey) {
      return;
    }
    stepTrackingRef.current = {
      index: activeStep,
      name: currentStep.name,
    };
    lastStepViewRef.current = stepKey;
    trackGAEvent("schedule_step_view", {
      source: "schedule_page_form",
      step_index: activeStep,
      step_name: currentStep.name,
      total_steps: totalSteps,
      ...analyticsContext,
    });
  }, [analyticsContext, activeStep, currentStep.name, totalSteps]);

  // Move focus to the step heading after a *user-initiated* step change so
  // keyboard / screen-reader users are told the step advanced. Gated on an
  // explicit flag (set by the nav handlers) rather than a mount guard, so it
  // never fires on mount — which would scroll the page to the form, and which
  // React Strict Mode's double-invoked mount effects would otherwise trigger.
  useEffect(() => {
    if (!shouldFocusHeadingRef.current) {
      return;
    }
    shouldFocusHeadingRef.current = false;
    window.setTimeout(() => {
      headingRef.current?.focus();
      revealFocused();
    }, 80);
  }, [activeStep]);

  useEffect(() => {
    const field = pendingFocusFieldRef.current;
    if (!field) {
      return;
    }
    pendingFocusFieldRef.current = null;
    window.requestAnimationFrame(() => {
      setFocus(field);
      revealFocused();
    });
  }, [activeStep, setFocus]);

  useEffect(() => {
    return () => {
      if (rateLimitTimerRef.current !== null) {
        window.clearTimeout(rateLimitTimerRef.current);
      }
    };
  }, []);

  const markScheduleStarted = () => {
    if (hasTrackedStart.current || typeof window === "undefined") return;
    hasTrackedStart.current = true;
    trackAnalyticsEvent(ANALYTICS_EVENTS.scheduleStart, {
      source: "schedule_page_form",
      ...analyticsContext,
    });
    const checkpoints = [30, 90];
    abandonmentTimersRef.current = checkpoints.map((seconds) =>
      window.setTimeout(() => {
        if (completionStateRef.current) {
          return;
        }
        const currentValues = getValues();
        const tracked = stepTrackingRef.current;
        trackGAEvent("schedule_abandonment_checkpoint", {
          source: "schedule_page_form",
          seconds_elapsed: seconds,
          step_index: tracked.index,
          step_name: tracked.name,
          scheduling_mode: currentValues.schedulingMode,
          appointment_type: currentValues.appointmentType || "unselected",
          is_emergency: currentValues.isEmergency ? "true" : "false",
          device_type: getDeviceType(),
          ...pageContext,
        });
      }, seconds * 1000),
    );
  };

  const handleFormChange = () => {
    markScheduleStarted();
    if (errorSummary.length > 0) {
      setErrorSummary([]);
    }
    if (status === "error" && !rateLimited) {
      setStatus("idle");
      setErrorMessage("");
    }
  };

  useEffect(() => {
    return () => {
      abandonmentTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      abandonmentTimersRef.current = [];
    };
  }, []);

  const updateErrorSummary = (fields: FieldPath<ScheduleFormValues>[]) => {
    const nextErrors: FieldErrorSummary[] = [];
    for (const field of fields) {
      const message = getFieldState(field).error?.message;
      if (typeof message === "string" && message.trim()) {
        nextErrors.push({ field, message });
      }
    }
    setErrorSummary(nextErrors);
    return nextErrors;
  };

  const trackFieldErrors = (
    errors: FieldErrorSummary[],
    stepConfig: StepConfig = currentStep,
  ) => {
    for (const error of errors) {
      trackGAEvent("schedule_field_error", {
        source: "schedule_page_form",
        field: error.field,
        error_type: error.message,
        step_index: steps.findIndex((entry) => entry.name === stepConfig.name) + 1,
        step_name: stepConfig.name,
        ...analyticsContext,
      });
    }
  };

  const goToNextStep = () => {
    markScheduleStarted();
    const currentFields = currentStep.fields;
    const currentValues = getValues();
    const validationResult =
      currentStep.name === "visit_needs"
        ? visitNeedsSchema.safeParse(currentValues)
        : schedulingPreferenceSchema.safeParse(currentValues);
    clearErrors(currentFields);

    if (!validationResult.success) {
      const errors = validationResult.error.issues.reduce<FieldErrorSummary[]>(
        (items, issue) => {
          const field = issue.path[0] as FieldPath<ScheduleFormValues> | undefined;
          if (!field || !currentFields.includes(field)) return items;
          if (items.some((item) => item.field === field)) return items;
          setError(field, { type: "manual", message: issue.message });
          items.push({ field, message: issue.message });
          return items;
        },
        [],
      );
      setErrorSummary(errors);
      trackFieldErrors(errors);
      if (errors[0]) {
        setFocus(errors[0].field);
        window.requestAnimationFrame(revealFocused);
      }
      return;
    }

    setErrorSummary([]);
    trackGAEvent("schedule_step_continue", {
      source: "schedule_page_form",
      step_index: activeStep,
      step_name: currentStep.name,
      total_steps: totalSteps,
      ...analyticsContext,
    });
    shouldFocusHeadingRef.current = true;
    setStep(Math.min(activeStep + 1, totalSteps));
  };

  const goToPreviousStep = () => {
    if (activeStep <= 1) {
      return;
    }
    setErrorSummary([]);
    trackGAEvent("schedule_back", {
      source: "schedule_page_form",
      step_index: activeStep,
      step_name: currentStep.name,
      ...analyticsContext,
    });
    shouldFocusHeadingRef.current = true;
    setStep(activeStep - 1);
  };

  const goToStepByName = (name: StepName) => {
    const index = steps.findIndex((entry) => entry.name === name);
    if (index >= 0) {
      setErrorSummary([]);
      shouldFocusHeadingRef.current = true;
      setStep(index + 1);
    }
  };

  const onSubmit = async (rawData: ScheduleFormValues) => {
    const sourceUrl = window.location.href;
    const leadAttribution = getLeadAttribution();
    const currentUtm = extractUtmParams(sourceUrl);
    const normalizedPhone = rawData.phone?.trim() ?? "";
    const normalizedEmail = rawData.email?.trim().toLowerCase() ?? "";

    // Mirror-schema check before we touch the network. `safeParse` (not
    // `parse`) so a drift between the form schema and the wire schema surfaces
    // as the normal error panel instead of an unhandled rejection that leaves
    // the button spinning with nothing on screen.
    const parsedPayload = scheduleRequestV2Schema.safeParse({
      isEmergency: rawData.isEmergency,
      appointmentType: rawData.appointmentType,
      schedulingMode: rawData.schedulingMode,
      preferredDays:
        rawData.schedulingMode === "choose_preferences"
          ? rawData.preferredDays
          : undefined,
      preferredTime:
        rawData.schedulingMode === "choose_preferences"
          ? rawData.preferredTime
          : undefined,
      firstName: rawData.firstName.trim(),
      lastName: rawData.lastName.trim(),
      phone: normalizedPhone || undefined,
      email: normalizedEmail || undefined,
      contactPreference: rawData.contactPreference,
      insuranceProvider: rawData.insuranceProvider?.trim() || undefined,
      message: rawData.message?.trim() || undefined,
      source: requestSource,
      sourceUrl,
      // Tags on this URL win; otherwise fall back to the tags from the visit
      // that brought the patient to the site (e.g. a Google Business Profile
      // link that landed on the homepage).
      utmParams:
        Object.keys(currentUtm).length > 0
          ? currentUtm
          : leadAttribution?.utm ?? {},
      attribution: leadAttribution?.attribution,
    });

    if (!parsedPayload.success) {
      setErrorMessage(
        "We couldn’t send your request. Please review your answers, or call the office.",
      );
      trackAnalyticsEvent(ANALYTICS_EVENTS.scheduleSubmitFailure, {
        source: "schedule_page_form",
        reason: "client_payload_invalid",
        ...analyticsContext,
      });
      setStatus("error");
      window.requestAnimationFrame(() => {
        errorAlertRef.current?.focus();
        revealFocused();
      });
      return;
    }

    const payload = parsedPayload.data as ScheduleRequestV2;

    if (submitInFlightRef.current || rateLimited) {
      return;
    }

    trackGAEvent("schedule_submit_attempt", {
      source: "schedule_page_form",
      step_index: activeStep,
      step_name: currentStep.name,
      total_steps: totalSteps,
      ...analyticsContext,
    });

    setStatus("submitting");
    setErrorMessage("");
    setErrorSummary([]);
    submitInFlightRef.current = true;

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      controller.abort();
    }, SCHEDULE_REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch("/api/schedule-request", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...payload,
          [HONEYPOT_FIELD]: honeypotRef.current?.value ?? "",
        }),
        signal: controller.signal,
      });

      const parsedBody = parseJsonBody(await response.text());
      const result = readScheduleRequestResult(response.status, parsedBody);
      const plan = planScheduleSubmitAnalytics(result);

      if (plan.showError && !result.accepted && !result.neutral) {
        throw new ScheduleSubmitError(result.message, {
          status: response.status,
          retryAfterSeconds:
            response.status === 429
              ? parseRetryAfterSeconds(response.headers.get("Retry-After"))
              : null,
        });
      }

      if (plan.emitSuccessEvents) {
        trackGAEvent("schedule_submit_success", {
          source: "schedule_page_form",
          contact_preference: rawData.contactPreference,
          ...analyticsContext,
        });
      }

      const leadEvent = plan.emitLead
        ? resolveAppointmentLeadEvent({
            submitted: true,
            success: true,
            formName: leadFormName,
            appointmentType: rawData.appointmentType,
            schedulingMode: rawData.schedulingMode,
            urgentFlag: rawData.isEmergency,
            contactPreference: rawData.contactPreference,
            leadChannel: leadAttribution?.attribution.channel ?? "unknown",
            pagePath: pageContext.page_path,
            pageCategory: pageContext.page_category,
          })
        : null;
      if (leadEvent && !leadEmittedRef.current) {
        leadEmittedRef.current = true;
        trackLeadConversion(leadEvent.eventName, leadEvent.properties);
      }

      if (plan.emitSuccessEvents) {
        trackGAEvent("schedule_submit", {
          appointment_type: rawData.appointmentType,
          insurance_status: rawData.insuranceProvider ? "provided" : "not_provided",
          urgent_flag: rawData.isEmergency ? "true" : "false",
        });

        if (rawData.isEmergency) {
          trackGAEvent("schedule_submit_emergency", {
            appointment_type: rawData.appointmentType,
            insurance_status: rawData.insuranceProvider ? "provided" : "not_provided",
            urgent_flag: "true",
          });
        }

        if (rawData.appointmentType === "New Patient Exam & Cleaning") {
          trackGAEvent("schedule_submit_new_patient", {
            appointment_type: rawData.appointmentType,
            insurance_status: rawData.insuranceProvider ? "provided" : "not_provided",
            urgent_flag: rawData.isEmergency ? "true" : "false",
          });
        }

        if (rawData.appointmentType === "Invisalign Consultation") {
          trackGAEvent("schedule_submit_invisalign", {
            appointment_type: rawData.appointmentType,
            insurance_status: rawData.insuranceProvider ? "provided" : "not_provided",
            urgent_flag: rawData.isEmergency ? "true" : "false",
          });
        }
      }

      if (plan.showConfirmation) {
        setPreviewConfirmation(
          typeof parsedBody === "object" && parsedBody !== null &&
          "preview" in parsedBody && parsedBody.preview === true &&
          "accepted" in parsedBody && parsedBody.accepted === false,
        );
        completionStateRef.current = true;
        setConfirmationDetails({
          method: rawData.contactPreference,
          destination:
            rawData.contactPreference === "phone"
              ? normalizedPhone
              : normalizedEmail,
        });
        setStatus("success");
        setStep(1);
        reset();
      }
    } catch (error) {
      if (error instanceof ScheduleSubmitError && error.status === 429) {
        setRateLimited(true);
        if (rateLimitTimerRef.current !== null) {
          window.clearTimeout(rateLimitTimerRef.current);
        }
        const waitMs = (error.retryAfterSeconds ?? 600) * 1000;
        rateLimitTimerRef.current = window.setTimeout(() => {
          setRateLimited(false);
          rateLimitTimerRef.current = null;
        }, waitMs);
      }
      setErrorMessage(getScheduleErrorMessage(error));
      trackAnalyticsEvent(ANALYTICS_EVENTS.scheduleSubmitFailure, {
        source: "schedule_page_form",
        reason: getScheduleFailureReason(error),
        ...analyticsContext,
      });
      setStatus("error");
      window.requestAnimationFrame(() => {
        errorAlertRef.current?.focus();
        revealFocused();
      });
    } finally {
      window.clearTimeout(timeoutId);
      submitInFlightRef.current = false;
    }
  };

  const onInvalidSubmit = () => {
    const invalidStep =
      steps.find((entry) =>
        entry.fields.some((field) => getFieldState(field).invalid),
      ) ?? currentStep;
    const errors = updateErrorSummary(invalidStep.fields);
    trackFieldErrors(errors, invalidStep);
    if (errors[0]) {
      const invalidStepIndex = steps.findIndex(
        (entry) => entry.name === invalidStep.name,
      );
      if (invalidStepIndex >= 0 && invalidStepIndex + 1 !== activeStep) {
        pendingFocusFieldRef.current = errors[0].field;
        setStep(invalidStepIndex + 1);
      } else {
        setFocus(errors[0].field);
        window.requestAnimationFrame(revealFocused);
      }
    }
  };

  if (status === "success") {
    return (
      <div
        ref={confirmationRef}
        tabIndex={-1}
        className={cn(
          "scroll-mt-24 outline-none",
          presentation === "funnel"
            ? "rounded-[28px] border border-evergreen-100 bg-[linear-gradient(180deg,#f3fbf6_0%,#ffffff_100%)] px-6 py-10 text-center shadow-[0_30px_90px_-60px_rgba(22,101,52,0.45)] sm:px-10"
            : "rounded-xl border border-evergreen-100 bg-evergreen-50 p-6 text-center",
        )}
        role="status"
      >
        <div className="inline-flex items-center justify-center rounded-full bg-evergreen-100 p-3">
          <CheckCircle2 className="h-8 w-8 text-evergreen-600" aria-hidden="true" />
        </div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-evergreen-700">
          {previewConfirmation ? "Preview only" : "Request Received"}
        </p>
        <h3 className="mt-3 font-heading text-[1.9rem] font-medium leading-tight tracking-[-0.01em] text-ink">
          {previewConfirmation
            ? "Preview complete. Nothing was sent."
            : responseTime === null
              ? "Your consultation request was sent."
              : "We'll confirm your appointment shortly."}
        </h3>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-ink-soft">
          {previewConfirmation ? (
            "This was a form demonstration. The office has not received a request and no appointment has been booked."
          ) : (
            <>
          Our team will follow up{responseTime ? ` ${responseTime}` : ""}
          {confirmationDetails ? (
            <>
              {" "}by {confirmationDetails.method} at{" "}
              <span className="font-semibold text-ink">
                {confirmationDetails.destination}
              </span>
            </>
          ) : (
            " by phone or email"
          )}{" "}
          to confirm an available time. Your visit is not booked until we confirm it.
            </>
          )}
        </p>
        <div className="mx-auto mt-6 max-w-xl rounded-2xl border border-cream-300 bg-white px-5 py-4 text-left">
          <p className="text-sm font-semibold text-ink">While you wait</p>
          <ul className="mt-2 space-y-2 text-sm leading-6 text-ink-soft">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-evergreen-600" aria-hidden="true" />
              <span>
                New patient? You can fill out the{" "}
                <a href="/patient-resources" className="ui-link-premium">
                  patient forms
                </a>{" "}
                ahead of time.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-evergreen-600" aria-hidden="true" />
              <span>
                Have your dental insurance card handy. We&apos;ll check your PPO
                benefits and explain your portion before treatment.
              </span>
            </li>
          </ul>
        </div>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a
            href={`tel:${officeInfo.phoneE164}`}
            className="ui-focus-premium inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 hover:bg-primary/95"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            Call the office
          </a>
          <a
            href="/contact"
            className="ui-focus-premium inline-flex min-h-11 items-center gap-2 rounded-full border border-cream-400 px-5 py-3 text-sm font-semibold text-ink-soft transition-colors hover:border-primary/35 hover:text-primary"
          >
            View office details
          </a>
        </div>
      </div>
    );
  }

  const submitInFlight = isSubmitting || status === "submitting";
  const submitDisabled = submitInFlight || rateLimited;
  const progressPercent = Math.round((activeStep / totalSteps) * 100);
  const formClasses = cn(
    presentation === "funnel" ? "space-y-7" : "space-y-6",
    className,
  );
  const reviewDays =
    formValues.preferredDays && formValues.preferredDays.length > 0
      ? formValues.preferredDays.join(", ")
      : "Any day";
  const reviewTime = formValues.preferredTime || "Any time";
  const nextButtonLabel =
    currentStep.name === "visit_needs" && schedulingMode === "choose_preferences"
      ? "Continue to Availability"
      : "Continue to Contact Details";

  return (
    <Form {...form}>
      <form
        onSubmit={handleSubmit(onSubmit, onInvalidSubmit)}
        onChangeCapture={handleFormChange}
        className={formClasses}
        autoComplete="on"
        noValidate
        aria-busy={submitInFlight}
        data-hj-suppress
      >
        {/* Honeypot — hidden from real users; bots that fill it are dropped. */}
        <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
          <label htmlFor="schedule-company">Company</label>
          <Input
            ref={honeypotRef}
            id="schedule-company"
            type="text"
            name={HONEYPOT_FIELD}
            tabIndex={-1}
            autoComplete="off"
          />
        </div>
        {presentation === "funnel" ? (
          <div className="!mt-0 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                Step {activeStep} of {totalSteps}
              </p>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <ShieldCheck className="h-3.5 w-3.5 text-primary/70" aria-hidden="true" />
                No medical details needed
              </span>
            </div>
            <div
              className="h-1.5 overflow-hidden rounded-full bg-cream-200"
              role="progressbar"
              aria-label="Appointment request progress"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuetext={`Step ${activeStep} of ${totalSteps}`}
            >
              <div
                className="h-full rounded-full bg-primary transition-all duration-300 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className="pt-3">
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="font-heading text-[1.7rem] font-medium leading-tight tracking-[-0.01em] text-ink outline-none sm:text-[1.9rem]"
              >
                {currentStep.title}
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-ink-soft">
                {currentStep.description}
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-cream-300 bg-cream-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
              Step {activeStep} of {totalSteps}
            </p>
            <h4
              ref={headingRef}
              tabIndex={-1}
              className="mt-1 text-lg font-semibold text-ink outline-none"
            >
              {currentStep.title}
            </h4>
            <p className="mt-1 text-sm text-ink-soft">{currentStep.description}</p>
            <div
              className="mt-3 h-2 overflow-hidden rounded-full bg-cream-300"
              role="progressbar"
              aria-label="Appointment request progress"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuetext={`Step ${activeStep} of ${totalSteps}`}
            >
              <div
                className="h-full rounded-full bg-primary transition-all duration-300 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {currentStep.name === "visit_needs" ? (
          <VisitNeedsStep
            control={control}
            presentation={presentation}
            collapseAppointmentTypes={collapseAppointmentTypes}
          />
        ) : null}
        {currentStep.name === "scheduling_preferences" ? (
          <PreferenceStep control={control} presentation={presentation} />
        ) : null}
        {currentStep.name === "contact_details" ? (
          <ContactStep
            control={control}
            contactPreference={formValues.contactPreference}
            presentation={presentation}
            remainingNotesCharacters={remainingNotesCharacters}
          />
        ) : null}

        {isFinalStep ? (
          <div className="rounded-2xl border border-cream-300 bg-cream-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
              Review your request
            </p>
            <div className="mt-3 space-y-3 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dl className="min-w-0">
                  <dt className="text-ink-muted">Visit</dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    {formValues.appointmentType || "Not selected yet"}
                    {formValues.isEmergency ? (
                      <span className="ml-2 inline-flex items-center rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-rose-700">
                        Urgent
                      </span>
                    ) : null}
                  </dd>
                </dl>
                <Button
                  type="button"
                  variant="link"
                  onClick={() => goToStepByName("visit_needs")}
                  className="h-auto shrink-0 gap-1 p-0 text-xs font-semibold text-primary no-underline hover:underline"
                >
                  <Pencil className="h-3 w-3" aria-hidden="true" />
                  Edit
                </Button>
              </div>
              <div className="flex items-start justify-between gap-3 border-t border-cream-300 pt-3">
                <dl className="min-w-0">
                  <dt className="text-ink-muted">Scheduling</dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    {schedulingMode === "first_available"
                      ? "Soonest available visit"
                      : `${reviewDays} · ${reviewTime}`}
                  </dd>
                </dl>
                <Button
                  type="button"
                  variant="link"
                  onClick={() =>
                    goToStepByName(
                      schedulingMode === "first_available"
                        ? "visit_needs"
                        : "scheduling_preferences",
                    )
                  }
                  className="h-auto shrink-0 gap-1 p-0 text-xs font-semibold text-primary no-underline hover:underline"
                >
                  <Pencil className="h-3 w-3" aria-hidden="true" />
                  Edit
                </Button>
              </div>
              <dl className="border-t border-cream-300 pt-3">
                <dt className="text-ink-muted">Confirmation</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {formValues.contactPreference === "phone" ? "Phone" : "Email"}
                  {formValues.contactPreference === "phone" && formValues.phone
                    ? ` · ${formValues.phone}`
                    : null}
                  {formValues.contactPreference === "email" && formValues.email
                    ? ` · ${formValues.email}`
                    : null}
                </dd>
              </dl>
            </div>
            <p className="mt-4 border-t border-cream-300 pt-3 text-xs leading-5 text-ink-muted">
              Sending this form requests a time; it does not book an appointment.
              We&apos;ll confirm the final date and time with you.
            </p>
          </div>
        ) : null}

        {errorSummary.length > 0 ? (
          <div
            className="rounded-lg border border-amber-200 bg-amber-50/90 p-3 text-sm text-amber-950"
            role="alert"
            aria-live="assertive"
          >
            <p className="mb-2 flex items-center gap-2 font-semibold">
              <TriangleAlert className="h-4 w-4" aria-hidden="true" />
              Please fix the fields marked in red:
            </p>
            <ul className="space-y-1">
              {errorSummary.map((item) => (
                <li key={item.field}>
                  <Button
                    type="button"
                    variant="link"
                    className="h-auto justify-start whitespace-normal p-0 text-left underline underline-offset-2 hover:text-amber-950"
                    onClick={() => {
                      setFocus(item.field);
                      revealFocused();
                    }}
                  >
                    {item.message}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {(status === "error" || rateLimited) && errorMessage ? (
          <div
            ref={errorAlertRef}
            tabIndex={-1}
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 outline-none focus-visible:ring-2 focus-visible:ring-red-400"
            role="alert"
            aria-live="assertive"
          >
            <p className="flex items-center gap-2 font-semibold">
              <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              Your request wasn&apos;t sent
            </p>
            <p className="mt-1.5 leading-6">{errorMessage}</p>
            <a
              href={`tel:${officeInfo.phoneE164}`}
              className="ui-focus-premium mt-2 inline-flex rounded text-sm font-semibold underline underline-offset-2"
            >
              Or call {officeInfo.phone}
            </a>
          </div>
        ) : null}

        {presentation === "funnel" ? (
          <div className="flex flex-col gap-3 border-t border-cream-300 pt-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] sm:flex-row sm:items-center sm:justify-between sm:border-cream-200 sm:pt-5 sm:pb-0">
            <p className="order-2 text-xs leading-5 text-ink-muted sm:order-1">
              {isFinalStep
                ? "Your request is not booked until our team confirms it."
                : "Most patients finish in under a minute."}
            </p>
            <div className="order-1 flex flex-col-reverse gap-2 min-[30rem]:flex-row sm:order-2 sm:min-w-[300px] sm:justify-end">
              {activeStep > 1 ? (
                <Button
                  type="button"
                  variant="outline"
                  className="ui-focus-premium min-h-12 rounded-full px-5 min-[30rem]:flex-none"
                  onClick={goToPreviousStep}
                  disabled={submitInFlight}
                >
                  <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
                  Back
                </Button>
              ) : null}
              {isFinalStep ? (
                <Button
                  type="submit"
                  className="ui-btn-primary min-h-12 rounded-full px-6 text-base font-semibold min-[30rem]:flex-1 sm:min-w-[200px]"
                  disabled={submitDisabled}
                >
                  {isSubmitting || status === "submitting"
                    ? "Sending request..."
                    : status === "error"
                      ? "Try Sending Again"
                      : "Send Appointment Request"}
                </Button>
              ) : (
                <Button
                  type="button"
                  className="ui-btn-primary min-h-12 rounded-full px-6 text-base font-semibold min-[30rem]:flex-1 sm:min-w-[180px]"
                  onClick={(event) => {
                    event.preventDefault();
                    goToNextStep();
                  }}
                  disabled={submitInFlight}
                >
                  {nextButtonLabel}
                  <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div
            className={cn(
              "-mx-2 border-t border-cream-300 px-2 pt-3",
              "pb-[calc(env(safe-area-inset-bottom)+0.75rem)] sm:-mx-0 sm:px-0",
            )}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <a
                href={`tel:${officeInfo.phoneE164}`}
                className="ui-focus-premium inline-flex min-h-11 items-center gap-2 rounded-lg border border-primary/30 px-3 py-2 text-sm font-semibold text-primary transition-colors hover:border-primary hover:bg-primary/5"
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                Need urgent help? Call now
              </a>
              <span className="text-xs text-ink-muted">
                {reviewPreview ? "Preview only" : responseTime ? `Response ${responseTime}` : "Office confirms availability"}
              </span>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="ui-focus-premium min-h-11 flex-1"
                onClick={goToPreviousStep}
                disabled={activeStep === 1 || submitInFlight}
              >
                <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
                Back
              </Button>
              {isFinalStep ? (
                <Button
                  type="submit"
                  className="ui-btn-primary min-h-11 flex-1 text-base font-semibold"
                  disabled={submitDisabled}
                >
                  {isSubmitting || status === "submitting"
                    ? "Sending request..."
                    : status === "error"
                      ? "Try Sending Again"
                      : "Send Appointment Request"}
                </Button>
              ) : (
                <Button
                  type="button"
                  className="ui-btn-primary min-h-11 flex-1 text-base font-semibold"
                  onClick={(event) => {
                    event.preventDefault();
                    goToNextStep();
                  }}
                  disabled={submitInFlight}
                >
                  {nextButtonLabel}
                  <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>
        )}
      </form>
    </Form>
  );
};

export default AppointmentForm;
