import { z } from "zod";

export const createBookingSchema = z.object({
  event_id: z
    .number({ error: "event_id must be a number" })
    .int("Must be an integer")
    .positive("Must be greater than 0"),
  tickets_booked: z
    .number({ error: "tickets_booked must be a number" })
    .int("Must be an integer")
    .positive("Must be greater than 0"),
});

export type CreatePayload = z.infer<typeof createBookingSchema>;
