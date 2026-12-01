import { z } from "zod";

const hasMaxTwoDecimals = (value: number) =>
  Number.isInteger(value * 100);

const dateField = z
  .string({ error: "Date is required" })
  .refine((v) => !Number.isNaN(Date.parse(v)), "Must be a valid date");

const fields = {
  title: z.string({ error: "Title is required" }).trim().min(1, "Title is required"),
  description: z
    .string({ error: "Description is required" })
    .trim()
    .min(1, "Description is required"),
  category: z.string({ error: "Category is required" }).trim().min(1, "Category is required"),
  date: dateField,
  location: z.string({ error: "Location is required" }).trim().min(1, "Location is required"),
  total_seats: z
    .number({ error: "total_seats must be a number" })
    .int("Must be an integer")
    .min(1, "Must be greater than 0")
    .max(2147483647, "Too large"),
  price: z
    .number({ error: "price must be a number" })
    .min(0, "Must be 0 or greater")
    .max(99999999.99, "Too large")
    .refine(hasMaxTwoDecimals, "Must have at most 2 decimal places"),
};

export const createEventSchema = z.object(fields);

export const updateEventSchema = z
  .object(fields)
  .partial()
  .refine((v) => Object.keys(v).length > 0, "At least one field is required");

export const searchQuerySchema = z.object({
  search: z.string().trim().optional(),
});
