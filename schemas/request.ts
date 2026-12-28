import { z } from "zod";

/**
 * Request status enum
 */
export const RequestStatus = z.enum(["pending", "approved", "rejected"]);

/**
 * Request type enum
 */
export const RequestType = z.enum(["booking", "participation"]);

/**
 * Booking request schema
 * When a user wants to book their event at a facility
 */
export const bookingRequestSchema = z.object({
  id: z.string(),
  type: z.literal("booking"),
  userId: z.string().min(1, "User ID is required"),
  facilityId: z.string().min(1, "Facility ID is required"),
  eventDetails: z.object({
    name: z.string().min(1, "Event name is required"),
    type: z.string().min(1, "Event type is required"),
    description: z.string().optional(),
    maxParticipants: z.number().min(1, "Max participants must be at least 1"),
    // Full event data stored so the event can be created on approval
    location: z.object({
      coordinates: z.tuple([z.number(), z.number()]),
      name: z.string(),
      address: z.string().optional(),
    }),
    startsAt: z.date(),
    endsAt: z.date(),
    participants: z.array(z.string()).optional(),
    visibility: z.enum(["Public", "Private"]),
  }),
  requestedDate: z.date(),
  requestedStartTime: z.date(),
  requestedEndTime: z.date(),
  // Name of the facility's bookable field/court that was requested (from Facility.fieldTypes)
  fieldType: z.string().optional(),
  status: RequestStatus,
  message: z.string().optional(),
  eventId: z.string().optional(), // populated when the event is created upon approval
  confirmationNumber: z.string().optional(), // human-readable reference, e.g. RB-20260602-AB3X7Q
  createdAt: z.date(),
  updatedAt: z.date(),
});

/**
 * Participation request schema
 * When a user wants to participate in a facility's event
 */
export const participationRequestSchema = z.object({
  id: z.string(),
  type: z.literal("participation"),
  userId: z.string().min(1, "User ID is required"),
  facilityId: z.string().min(1, "Facility ID is required"),
  eventId: z.string().min(1, "Event ID is required"),
  status: RequestStatus,
  message: z.string().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

/**
 * Union type for all request types
 */
export const requestSchema = z.discriminatedUnion("type", [
  bookingRequestSchema,
  participationRequestSchema,
]);

/**
 * TypeScript types derived from schemas
 */
export type BookingRequest = z.infer<typeof bookingRequestSchema>;
export type ParticipationRequest = z.infer<typeof participationRequestSchema>;
export type Request = z.infer<typeof requestSchema>;
export type RequestStatusType = z.infer<typeof RequestStatus>;
export type RequestTypeType = z.infer<typeof RequestType>;

/**
 * Create booking request schema (without id, timestamps and status - set by service)
 */
export const createBookingRequestSchema = bookingRequestSchema.omit({
  id: true,
  status: true,
  createdAt: true,
  updatedAt: true,
});

/**
 * Create participation request schema (without id, timestamps and status - set by service)
 */
export const createParticipationRequestSchema = participationRequestSchema.omit({
  id: true,
  status: true,
  createdAt: true,
  updatedAt: true,
});

export type CreateBookingRequest = z.infer<typeof createBookingRequestSchema>;
export type CreateParticipationRequest = z.infer<typeof createParticipationRequestSchema>;


