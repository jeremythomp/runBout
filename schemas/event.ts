import { z } from "zod";

const locationSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  address: z.string().optional(),
});

export const createEventSchema = z.object({
  eventName: z.string().min(1, "Event name is required").min(3, "Event name must be at least 3 characters"),
  eventType: z.string().min(1, "Event type is required"),
  location: locationSchema,
  startDateTime: z.date({
    required_error: "Start date and time is required",
  }).refine((date) => date > new Date(), {
    message: "Start date and time must be in the future",
  }),
  endDateTime: z.date({
    required_error: "End date and time is required",
  }).refine((date) => date > new Date(), {
    message: "End date and time must be in the future",
  }),
  description: z.string().optional(),
  maxParticipants: z.number().min(2, "Maximum participants must be at least 2"),
  visibility: z.enum(["public", "private"], {
    required_error: "Event visibility is required",
  }),
}).refine((data) => data.endDateTime > data.startDateTime, {
  message: "End time must be after start time",
  path: ["endDateTime"],
});

export type CreateEventFormData = z.infer<typeof createEventSchema>;