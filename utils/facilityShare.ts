import { buildGoogleMapsSearchUrl } from "@/utils/mapsLink";
import {
  formatTimeDisplay,
  OpeningHours,
  ORDERED_WEEK,
  WeekdayKey,
} from "@/utils/openingHours";

const DESCRIPTION_MAX_LENGTH = 300;

const DAY_ABBREV: Record<WeekdayKey, string> = {
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
  Friday: "Fri",
  Saturday: "Sat",
  Sunday: "Sun",
};

function truncateDescription(text: string, maxLength = DESCRIPTION_MAX_LENGTH): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxLength) return trimmed;

  const slice = trimmed.slice(0, maxLength);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > maxLength * 0.6 ? slice.slice(0, lastSpace) : slice;
  return `${cut.trimEnd()}...`;
}

function hoursTextForDay(openingHours: OpeningHours, day: WeekdayKey): string {
  const schedule = openingHours[day];
  if (!schedule || !schedule.isOpen) return "Closed";
  return `${formatTimeDisplay(schedule.openTime)} – ${formatTimeDisplay(schedule.closeTime)}`;
}

function formatDayRange(start: WeekdayKey, end: WeekdayKey): string {
  const startAbbrev = DAY_ABBREV[start];
  const endAbbrev = DAY_ABBREV[end];
  return start === end ? startAbbrev : `${startAbbrev}–${endAbbrev}`;
}

/** Groups consecutive days with identical hours into compact lines. */
export function formatOpeningHoursSummary(openingHours?: OpeningHours): string[] {
  if (!openingHours || Object.keys(openingHours).length === 0) return [];

  const lines: string[] = [];
  let rangeStart: WeekdayKey = ORDERED_WEEK[0];
  let rangeEnd: WeekdayKey = ORDERED_WEEK[0];
  let currentHours = hoursTextForDay(openingHours, ORDERED_WEEK[0]);

  for (let i = 1; i < ORDERED_WEEK.length; i++) {
    const day = ORDERED_WEEK[i];
    const dayHours = hoursTextForDay(openingHours, day);

    if (dayHours === currentHours) {
      rangeEnd = day;
    } else {
      lines.push(`${formatDayRange(rangeStart, rangeEnd)}: ${currentHours}`);
      rangeStart = day;
      rangeEnd = day;
      currentHours = dayHours;
    }
  }

  lines.push(`${formatDayRange(rangeStart, rangeEnd)}: ${currentHours}`);
  return lines;
}

export interface FormatFacilityShareMessageParams {
  name: string;
  facilityType?: string;
  description?: string;
  address?: string;
  coordinates?: [number, number];
  phone?: string;
  openingHours?: OpeningHours;
}

/**
 * Plain-text body for system share sheet (e.g. WhatsApp). Includes description,
 * location with maps link, grouped opening hours, and phone when available.
 */
export function formatFacilityShareMessage({
  name,
  facilityType,
  description,
  address,
  coordinates,
  phone,
  openingHours,
}: FormatFacilityShareMessageParams): string {
  const displayName = name.trim() || "Facility";
  const titleLine = facilityType?.trim()
    ? `${displayName} (${facilityType.trim()})`
    : displayName;

  const sections: string[] = [titleLine];

  const desc = description?.trim();
  if (desc) {
    sections.push("", truncateDescription(desc));
  }

  const locationAddress = address?.trim();
  if (locationAddress || coordinates) {
    const mapsUrl = buildGoogleMapsSearchUrl({
      coordinates,
      venue: displayName,
      address: locationAddress,
    });
    sections.push(
      "",
      ...(locationAddress ? [`Location: ${locationAddress}`, mapsUrl] : [mapsUrl])
    );
  }

  const hoursLines = formatOpeningHoursSummary(openingHours);
  if (hoursLines.length > 0) {
    sections.push("", "Opening hours:", ...hoursLines);
  }

  const phoneNumber = phone?.trim();
  if (phoneNumber) {
    sections.push("", `Phone: ${phoneNumber}`);
  }

  sections.push("", "Shared from Runbout");
  return sections.join("\n");
}
