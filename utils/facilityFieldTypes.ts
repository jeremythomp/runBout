/**
 * Helpers for deriving a facility's bookable "field types" (e.g. "Basketball
 * court") from its free-text `facilityFeatures` list, and for resolving the
 * field types to show in the event-creation "Field Type" picker.
 *
 * `facilityFeatures` is a single free-text list captured during onboarding
 * that mixes bookable playing spaces with building amenities (seating,
 * changing rooms, showers, restrooms, lighting, etc). The keyword list below
 * is used to filter those amenities out when deriving field types for
 * facilities that haven't been backfilled with a dedicated `fieldTypes` list.
 */

export interface NamedQuantityItem {
  name: string;
  quantity: number;
}

/**
 * Case-insensitive substrings that identify a `facilityFeatures` entry as a
 * building amenity rather than a bookable playing space.
 */
export const AMENITY_FEATURE_KEYWORDS: string[] = [
  "seating",
  "changing room",
  "shower",
  "restroom",
  "bathroom",
  "toilet",
  "lighting",
  "parking",
  "locker",
  "wifi",
  "wi-fi",
  "canteen",
  "cafeteria",
  "concession",
  "air condition",
  "security",
  "cctv",
  "first aid",
  "reception",
  "lobby",
  "vending",
  "storage",
  "office",
];

const COURT_SURFACE_PREFIX = /^court surface:\s*/i;

const isAmenityFeatureName = (name: string): boolean => {
  const lower = name.toLowerCase();
  return AMENITY_FEATURE_KEYWORDS.some((keyword) => lower.includes(keyword));
};

/**
 * Filters a facility's raw `facilityFeatures` list down to entries that look
 * like bookable playing spaces, stripping a leading "Court Surface:" prefix
 * (used by some facilities to describe the playing surface itself).
 */
export const deriveFieldTypesFromFeatures = (
  features: NamedQuantityItem[] | undefined | null
): NamedQuantityItem[] => {
  if (!Array.isArray(features)) return [];

  return features
    .filter((feature) => feature && typeof feature.name === "string" && feature.name.trim())
    .filter((feature) => !isAmenityFeatureName(feature.name))
    .map((feature) => ({
      name: feature.name.replace(COURT_SURFACE_PREFIX, "").trim(),
      quantity: feature.quantity,
    }))
    .filter((feature) => feature.name.length > 0);
};

export interface FacilityFieldTypeSource {
  fieldTypes?: NamedQuantityItem[] | null;
  facilityType?: string | null;
}

/**
 * Resolves the field types to display in the "Field Type" picker.
 *
 * Prefers the facility's dedicated `fieldTypes` list. Falls back to a single
 * entry derived from `facilityType` when `fieldTypes` hasn't been populated
 * yet (e.g. facilities created before this field existed and not yet
 * backfilled). Deliberately does NOT fall back to raw `facilityFeatures`, so
 * building amenities can never reappear in the picker.
 */
export const resolveFieldTypes = (
  facility: FacilityFieldTypeSource | null | undefined
): NamedQuantityItem[] => {
  if (!facility) return [];

  if (Array.isArray(facility.fieldTypes) && facility.fieldTypes.length > 0) {
    return facility.fieldTypes;
  }

  if (facility.facilityType && facility.facilityType.trim()) {
    return [{ name: facility.facilityType.trim(), quantity: 1 }];
  }

  return [];
};
