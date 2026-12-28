import { buildGoogleMapsSearchUrl } from "@/utils/mapsLink";

const formatTime = (date: Date): string =>
  date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

export interface FormatEventShareMessageParams {
  name: string;
  type: string;
  hostName: string;
  startsAt: Date;
  endsAt: Date;
  venue: string;
  address?: string;
  coordinates: [number, number];
}

/**
 * Plain-text body for system share sheet (e.g. WhatsApp). Uses the same
 * 12h time formatting as the event detail screen.
 */
export function formatEventShareMessage({
  name,
  type,
  hostName,
  startsAt,
  endsAt,
  venue,
  address,
  coordinates,
}: FormatEventShareMessageParams): string {
  const dateStr = startsAt.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const timeRange = `${formatTime(startsAt)} - ${formatTime(endsAt)}`;

  const mapsUrl = buildGoogleMapsSearchUrl({ coordinates, venue, address });
  const whereLines = [
    `Where: ${venue}`,
    ...(address ? [address] : []),
    mapsUrl,
  ];

  return [
    name.trim() || "Event",
    "",
    `When: ${dateStr} · ${timeRange}`,
    "",
    ...whereLines,
    "",
    `Type: ${type}`,
    "",
    `Organizer: ${hostName}`,
    "",
    "Shared from Runbout",
  ].join("\n");
}
