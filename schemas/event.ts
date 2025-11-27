import { z } from "zod";

const locationSchema = z.object({
  coordinates: z.tuple([z.number(), z.number()]), // [latitude, longitude]
  name: z.string().min(1, "Location name is required"),
  address: z.string().optional(),
});

export const createEventSchema = z.object({
  name: z.string().min(1, "Event name is required").min(3, "Event name must be at least 3 characters"),
  type: z.string().min(1, "Event type is required"),
  location: locationSchema,
  startsAt: z.date({
    required_error: "Start date and time is required",
  }).refine((date) => date > new Date(), {
    message: "Start date and time must be in the future",
  }),
  endsAt: z.date({
    required_error: "End date and time is required",
  }).refine((date) => date > new Date(), {
    message: "End date and time must be in the future",
  }),
  description: z.string().optional(),
  maxParticipants: z.number().min(2, "Maximum participants must be at least 2"),
  visibility: z.enum(["Public", "Private"], {
    required_error: "Event visibility is required",
  }),
  participants: z.array(z.string()),
  facilityId: z.string().optional(),
}).refine((data) => data.endsAt > data.startsAt, {
  message: "End time must be after start time",
  path: ["endsAt"],
});

export type CreateEventFormData = z.infer<typeof createEventSchema>;