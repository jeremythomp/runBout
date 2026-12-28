/** Opens in the recipient's maps app or browser (WhatsApp etc. linkify https URLs). */
export function buildGoogleMapsSearchUrl(params: {
  coordinates?: [number, number];
  venue: string;
  address?: string;
}): string {
  const coords = params.coordinates;
  const lat = coords?.[0];
  const lng = coords?.[1];
  const hasCoords =
    typeof lat === "number" &&
    typeof lng === "number" &&
    !Number.isNaN(lat) &&
    !Number.isNaN(lng);

  if (hasCoords) {
    return `https://www.google.com/maps/search/?api=1&query=${lat}%2C${lng}`;
  }

  const text = [params.venue, params.address].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text.trim() || "Location")}`;
}
