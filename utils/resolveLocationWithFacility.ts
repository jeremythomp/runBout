import { Facility, findClosestFacility } from "@/services/FacilityService";

/**
 * Shape aligned with LocationPicker.LocationData — kept local to avoid import cycles.
 */
export interface ResolvedLocationPayload {
  latitude: number;
  longitude: number;
  address?: string;
  facilityId?: string;
  facilityName?: string;
}

export type FacilityWithDistance = Facility & { distance: number };

export type FindClosestFacilityFn = (
  latitude: number,
  longitude: number,
  threshold?: number
) => Promise<FacilityWithDistance | null>;

/**
 * If a registered facility exists within proximity of the coordinates, snaps
 * latitude, longitude, address, facilityId and facilityName to that facility's
 * canonical profile. Otherwise keeps the user's coordinates and fallback address,
 * without facility fields.
 */
export async function resolveLocationWithNearestFacility(
  latitude: number,
  longitude: number,
  fallbackAddress: string | undefined,
  options: {
    disableFacilityDetection?: boolean;
    findClosestFacilityFn?: FindClosestFacilityFn;
  } = {}
): Promise<{ location: ResolvedLocationPayload; matched: FacilityWithDistance | null }> {
  const { disableFacilityDetection = false, findClosestFacilityFn = findClosestFacility } =
    options;

  if (disableFacilityDetection) {
    return {
      location: {
        latitude,
        longitude,
        address: fallbackAddress,
      },
      matched: null,
    };
  }

  try {
    const closest = await findClosestFacilityFn(latitude, longitude);
    if (closest) {
      return {
        location: {
          latitude: closest.location.latitude,
          longitude: closest.location.longitude,
          address: closest.address || closest.location.address || fallbackAddress,
          facilityId: closest.id,
          facilityName: closest.facilityName,
        },
        matched: closest,
      };
    }
  } catch (err) {
    console.error("[resolveLocationWithNearestFacility]", err);
  }

  return {
    location: {
      latitude,
      longitude,
      address: fallbackAddress,
    },
    matched: null,
  };
}
