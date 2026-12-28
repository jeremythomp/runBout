import {
  dayScheduleSchema as _dayScheduleSchema,
  openingHoursSchema as _openingHoursSchema,
} from "@/schemas/facility";
import { z } from "zod";

export const signupSchema = z
  .object({
    firstName: z
      .string()
      .min(1, "First name is required")
      .max(50, "First name must be less than 50 characters"),
    lastName: z
      .string()
      .min(1, "Last name is required")
      .max(50, "Last name must be less than 50 characters"),
    day: z
      .string()
      .min(1, "Day is required")
      .regex(/^(0?[1-9]|[12][0-9]|3[01])$/, "Please enter a valid day (1-31)"),
    month: z
      .string()
      .min(1, "Month is required")
      .regex(/^(0?[1-9]|1[0-2])$/, "Please enter a valid month (1-12)"),
    year: z
      .string()
      .min(4, "Year is required")
      .regex(/^(19|20)\d{2}$/, "Please enter a valid year"),
    email: z.string().email("Please enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        "Password must contain at least one uppercase letter, one lowercase letter, and one number"
      ),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  })
  .refine(
    (data) => {
      const currentYear = new Date().getFullYear();
      const birthYear = parseInt(data.year);
      const age = currentYear - birthYear;
      return age >= 13;
    },
    {
      message: "You must be at least 13 years old",
      path: ["year"],
    }
  );

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  rememberMe: z.boolean(),
});

export const facilitySignupSchema = z.object({
  facilityName: z.string().min(1, "Facility name is required").max(100, "Facility name must be less than 100 characters"),
  facilityType: z.string().min(1, "Facility type is required").max(50, "Facility type must be less than 50 characters"),
  primaryContact: z.string().min(1, "Primary contact is required").max(100, "Primary contact must be less than 100 characters"),
  // Update address to be an object with location data
  address: z.object({
    address: z.string().min(1, "Address is required"),
    latitude: z.number(),
    longitude: z.number(),
  }).refine((data) => data.address.length > 0, {
    message: "Address is required",
  }),
  phone: z.string()
    .min(1, "Phone number is required")
    .regex(/^[\+]?[1-9][\d]{0,15}$/, "Please enter a valid phone number"),
  email: z.string().email("Please enter a valid email"),
  businessRegistrationNumber: z.string()
    .min(1, "Business registration number is required")
    .max(50, "Business registration number must be less than 50 characters"),
  password: z.string()
    .min(6, "Password must be at least 6 characters")
    .max(100, "Password must be less than 100 characters"),
  confirmPassword: z.string().min(1, "Please confirm your password"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

// Schedule types — re-exported from schemas/facility for a single source of truth.
export { dayScheduleSchema, openingHoursSchema } from "@/schemas/facility";

export const facilityOnboardingStep1Schema = z.object({
  description: z.string().max(500, "Description must be less than 500 characters").optional(),
  openingHours: _openingHoursSchema,
});

// Facility onboarding step 2 types
export const facilityFeatureSchema = z.object({
  name: z.string().min(1, "Feature name is required"),
  quantity: z.number().min(0, "Quantity must be 0 or greater").default(1),
});

export const fieldTypeSchema = z.object({
  name: z.string().min(1, "Field type name is required"),
  quantity: z.number().min(0, "Quantity must be 0 or greater").default(1),
});

export const amenitySchema = z.object({
  name: z.string().min(1, "Amenity name is required"),
  added: z.boolean().default(false),
});

export const equipmentSchema = z.object({
  name: z.string().min(1, "Equipment name is required"),
  quantity: z.number().min(0, "Quantity must be 0 or greater").default(1),
});

export const facilityOnboardingStep2Schema = z.object({
  fieldTypes: z.array(fieldTypeSchema),
  facilityFeatures: z.array(facilityFeatureSchema),
  amenities: z.array(amenitySchema),
  equipment: z.array(equipmentSchema),
});

export type SignupFormData = z.infer<typeof signupSchema>;
export type LoginFormData = z.infer<typeof loginSchema>;
export type FacilitySignupFormData = z.infer<typeof facilitySignupSchema>;
export type FacilityOnboardingStep1FormData = z.infer<typeof facilityOnboardingStep1Schema>;
export type DaySchedule = z.infer<typeof _dayScheduleSchema>;
export type FacilityOnboardingStep2FormData = z.infer<typeof facilityOnboardingStep2Schema>;
export type FacilityFeature = z.infer<typeof facilityFeatureSchema>;
export type FieldType = z.infer<typeof fieldTypeSchema>;
export type Amenity = z.infer<typeof amenitySchema>;
export type Equipment = z.infer<typeof equipmentSchema>;