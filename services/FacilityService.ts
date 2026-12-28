import { collection, doc, getDoc, getDocs, getFirestore, query, where } from "@react-native-firebase/firestore";
import { calculateDistance } from "@/utils/distance";
import { normalizeOpeningHours, OpeningHours } from "@/utils/openingHours";

const db = getFirestore();

// Proximity threshold in meters
const PROXIMITY_THRESHOLD = 100;

export type AmenityItem = { name: string; isAvailable?: boolean; added?: boolean };

export const normalizeAmenities = (raw: unknown): AmenityItem[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((a) => {
      if (typeof a === "string") return { name: a, added: true };
      if (a && typeof a === "object" && typeof (a as any).name === "string") {
        return {
          name: (a as any).name,
          added: (a as any).added,
          isAvailable: (a as any).isAvailable,
        };
      }
      return null;
    })
    .filter((x): x is AmenityItem => !!x && !!x.name.trim());
};

export interface Facility {
  id: string;
  facilityName: string;
  facilityType: string;
  address: string;
  location: { 
    latitude: number; 
    longitude: number; 
    address: string;
  };
  phone: string;
  description?: string;
  fieldTypes?: { name: string; quantity: number }[];
  facilityFeatures?: { name: string; quantity: number }[];
  amenities?: AmenityItem[];
  equipment?: { name: string; quantity: number }[];
  openingHours?: OpeningHours;
  primaryContact?: string;
  businessRegistrationNumber?: string;
}

/**
 * Fetch a single facility by its user document ID
 */
export const getFacilityById = async (id: string): Promise<Facility | null> => {
  try {
    const docSnap = await getDoc(doc(db, "users", id));
    if (!docSnap.exists()) return null;
    const data = docSnap.data() || {};
    if (!data.isFacility) return null;
    return {
      id: docSnap.id,
      facilityName: data.facilityName || "Unknown Facility",
      facilityType: data.facilityType || "Facility",
      address: data.address || data.location?.address || "",
      location: {
        latitude: data.location?.latitude ?? 0,
        longitude: data.location?.longitude ?? 0,
        address: data.location?.address || data.address || "",
      },
      phone: data.phone || "",
      description: data.description,
      fieldTypes: data.fieldTypes,
      facilityFeatures: data.facilityFeatures,
      amenities: normalizeAmenities(data.amenities),
      equipment: data.equipment,
      openingHours: normalizeOpeningHours(data.openingHours),
      primaryContact: data.primaryContact,
      businessRegistrationNumber: data.businessRegistrationNumber,
    };
  } catch (error) {
    console.error("Error fetching facility by id:", error);
    return null;
  }
};

/**
 * Fetch all facilities from Firestore
 */
export const getAllFacilities = async (): Promise<Facility[]> => {
  try {
    const usersRef = collection(db, "users");
    const facilitiesQuery = query(usersRef, where("isFacility", "==", true));
    
    const querySnapshot = await getDocs(facilitiesQuery);
    
    const facilities: Facility[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();

      // Exclude facilities that have not yet been approved.
      // Missing facilityStatus is treated as approved for backward compatibility
      // with existing accounts created before this field was introduced.
      const status = data.facilityStatus;
      if (status === "pending" || status === "rejected") return;

      // Ensure the facility has location data
      if (data.location && data.location.latitude && data.location.longitude) {
        facilities.push({
          id: doc.id,
          facilityName: data.facilityName || "Unknown Facility",
          facilityType: data.facilityType || "Facility",
          address: data.address || data.location?.address || "",
          location: {
            latitude: data.location.latitude,
            longitude: data.location.longitude,
            address: data.location.address || data.address || "",
          },
          phone: data.phone || "",
          description: data.description,
          fieldTypes: data.fieldTypes,
          facilityFeatures: data.facilityFeatures,
          amenities: normalizeAmenities(data.amenities),
          equipment: data.equipment,
          openingHours: normalizeOpeningHours(data.openingHours),
          primaryContact: data.primaryContact,
          businessRegistrationNumber: data.businessRegistrationNumber,
        });
      }
    });
    
    return facilities;
  } catch (error: any) {
    // Handle specific Firestore errors
    if (error?.code === 'firestore/permission-denied') {
      return []; // Return empty array instead of throwing
    }
    
    console.error("Error fetching facilities:", error);
    return []; // Return empty array for any other errors to prevent app crashes
  }
};

/**
 * Get facilities near a specific location
 * @param latitude - Latitude of the location
 * @param longitude - Longitude of the location
 * @param threshold - Distance threshold in meters (default: 100m)
 * @returns Array of nearby facilities with their distances
 */
export const getFacilitiesNearby = async (
  latitude: number,
  longitude: number,
  threshold: number = PROXIMITY_THRESHOLD
): Promise<(Facility & { distance: number })[]> => {
  try {
    const allFacilities = await getAllFacilities();
    
    // If no facilities found, return empty array
    if (!allFacilities || allFacilities.length === 0) {
      return [];
    }
    
    const nearbyFacilities = allFacilities
      .map(facility => {
        const distance = calculateDistance(
          latitude,
          longitude,
          facility.location.latitude,
          facility.location.longitude
        );
        
        return { ...facility, distance };
      })
      .filter(facility => facility.distance <= threshold)
      .sort((a, b) => a.distance - b.distance); // Sort by distance, closest first
    
    return nearbyFacilities;
  } catch (error) {
    console.error("Error getting nearby facilities:", error);
    return []; // Return empty array instead of throwing
  }
};

/**
 * Find the closest facility to a specific location within threshold
 * @param latitude - Latitude of the location
 * @param longitude - Longitude of the location
 * @param threshold - Distance threshold in meters (default: 100m)
 * @returns The closest facility with its distance, or null if none within threshold
 */
export const findClosestFacility = async (
  latitude: number,
  longitude: number,
  threshold: number = PROXIMITY_THRESHOLD
): Promise<(Facility & { distance: number }) | null> => {
  try {
    const nearbyFacilities = await getFacilitiesNearby(latitude, longitude, threshold);
    
    return nearbyFacilities.length > 0 ? nearbyFacilities[0] : null;
  } catch (error) {
    console.error("Error finding closest facility:", error);
    return null;
  }
};

/**
 * FacilityService class for facility-related operations
 */
export class FacilityService {
  async getAllFacilities(): Promise<Facility[]> {
    return getAllFacilities();
  }

  async getFacilitiesNearby(
    latitude: number,
    longitude: number,
    threshold?: number
  ): Promise<(Facility & { distance: number })[]> {
    return getFacilitiesNearby(latitude, longitude, threshold);
  }

  async findClosestFacility(
    latitude: number,
    longitude: number,
    threshold?: number
  ): Promise<(Facility & { distance: number }) | null> {
    return findClosestFacility(latitude, longitude, threshold);
  }
}

