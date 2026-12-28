import { canonicalize, parseTimeToMinutes } from "@/utils/openingHours";
import { z } from "zod";

// Facility Basic Info
export interface FacilityBasicInfo {
  facilityName: string;
  facilityType: string;
  description?: string;
}

// Facility Contact Info
export interface FacilityContactInfo {
  primaryContact: string;
  phone: string;
  email: string;
}

// Opening Hours (day schedule)
export interface DaySchedule {
  isOpen: boolean;
  openTime: string;
  closeTime: string;
}

export interface OpeningHoursData {
  [day: string]: DaySchedule;
}

// Equipment Rental
export interface EquipmentRental {
  name: string;
  cost: number;
  quantity: number;
  available: boolean;
}

// Facility Amenity
export interface FacilityAmenity {
  name: string;
  added: boolean;
}

// Facility Feature (from onboarding)
export interface FacilityFeature {
  name: string;
  quantity: number;
}

// Facility Field Type (bookable playing spaces, e.g. "Basketball court")
export interface FieldType {
  name: string;
  quantity: number;
}

// Facility Admin
export interface FacilityAdmin {
  firstName: string;
  lastName: string;
  email: string;
}

// Zod schemas for validation
export const facilityBasicInfoSchema = z.object({
  facilityName: z.string().min(1, "Facility name is required"),
  facilityType: z.string().min(1, "Facility type is required"),
  description: z.string().optional(),
});

export const facilityContactInfoSchema = z.object({
  primaryContact: z.string().min(1, "Primary contact is required"),
  phone: z.string().min(1, "Phone number is required"),
  email: z.string().email("Valid email is required"),
});

/**
 * Accepts any time string parseable by parseTimeToMinutes (24-hour or
 * 12-hour AM/PM) and stores it canonicalized as 24-hour "HH:MM".
 */
const timeString = z
  .string()
  .refine((v) => parseTimeToMinutes(v) !== null, {
    message: "Invalid time format",
  })
  .transform((v) => canonicalize(v));

export const dayScheduleSchema = z.object({
  isOpen: z.boolean(),
  openTime: timeString,
  closeTime: timeString,
});

export const openingHoursSchema = z.object({
  Monday: dayScheduleSchema,
  Tuesday: dayScheduleSchema,
  Wednesday: dayScheduleSchema,
  Thursday: dayScheduleSchema,
  Friday: dayScheduleSchema,
  Saturday: dayScheduleSchema,
  Sunday: dayScheduleSchema,
});

export const equipmentRentalSchema = z.object({
  name: z.string().min(1, "Equipment name is required"),
  cost: z.number().min(0, "Cost must be 0 or greater"),
  quantity: z.number().min(0, "Quantity must be 0 or greater"),
  available: z.boolean().default(true),
});

export const amenitySchema = z.object({
  name: z.string().min(1, "Amenity name is required"),
  added: z.boolean().default(false),
});

export const facilityFeatureSchema = z.object({
  name: z.string().min(1, "Feature name is required"),
  quantity: z.number().min(0, "Quantity must be 0 or greater"),
});

export const fieldTypeSchema = z.object({
  name: z.string().min(1, "Field type name is required"),
  quantity: z.number().min(0, "Quantity must be 0 or greater"),
});

export const facilityAdminSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Valid email is required"),
});

// Type exports
export type FacilityBasicInfoFormData = z.infer<typeof facilityBasicInfoSchema>;
export type FacilityContactInfoFormData = z.infer<typeof facilityContactInfoSchema>;
export type OpeningHoursFormData = z.infer<typeof openingHoursSchema>;
export type EquipmentRentalFormData = z.infer<typeof equipmentRentalSchema>;
export type AmenityFormData = z.infer<typeof amenitySchema>;
export type FacilityFeatureFormData = z.infer<typeof facilityFeatureSchema>;
export type FieldTypeFormData = z.infer<typeof fieldTypeSchema>;
export type FacilityAdminFormData = z.infer<typeof facilityAdminSchema>;

