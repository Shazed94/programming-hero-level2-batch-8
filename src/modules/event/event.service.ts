import type { z } from "zod";
import { pool } from "../../config/db";
import type { IEvent } from "../../types";
import AppError from "../../utils/AppError";
import type { createEventSchema, updateEventSchema } from "./event.validation";

type CreatePayload = z.infer<typeof createEventSchema>;
type UpdatePayload = z.infer<typeof updateEventSchema>;

const createEventIntoDB = async (
  payload: CreatePayload,
  organizerId: number,
) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;
  const result = await pool.query<IEvent>(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizerId,
    ],
  );
  return result.rows[0]!;
};

const getAllEventsFromDB = async (search?: string) => {
  if (search) {
    const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
    const result = await pool.query<IEvent>(
      `SELECT * FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC, id DESC`,
      [pattern],
    );
    return result.rows;
  }
  const result = await pool.query<IEvent>(
    `SELECT * FROM events ORDER BY created_at DESC, id DESC`,
  );
  return result.rows;
};

const getSingleEventFromDB = async (id: number) => {
  const result = await pool.query(
    `SELECT
    events.*,
    json_build_object(
        'id', users.id,
        'name', users.name,
        'email', users.email
      ) AS organizer
      FROM events
      JOIN users
          ON users.id = events.organizer_id
      WHERE events.id = $1;`,
    [id],
  );
  const row = result.rows[0];
  
  if (!row) throw new AppError(404, "Event not found");

  const { organizer, created_at, updated_at, ...event } = row;
  return {
    ...event,
    organizer,
    created_at,
    updated_at,
  };
};

//* Checks existence (404) and ownership (403)
const findOwnedEvent = async (id: number, userId: number) => {
  const result = await pool.query<IEvent>(
    `SELECT * FROM events WHERE id = $1`,
    [id],
  );
  const event = result.rows[0];
  console.log(event);
  console.log(userId);
  if (!event) throw new AppError(404, "Event not found");
  if (event.organizer_id !== userId) {
    throw new AppError(403, "You can only modify your own events");
  }
  return event;
};

const getConfirmedTickets = async (eventId: number) => {
  const result = await pool.query<{ sold: string }>(
    `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
     FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId],
  );
  return Number(result.rows[0]?.sold ?? 0);
};

const updateEventInDB = async (
  id: number,
  userId: number,
  payload: UpdatePayload,
) => {
  await findOwnedEvent(id, userId);

  const columns: string[] = [];
  const values: unknown[] = [];
  // Keys come from the zod schema (never raw user input); values stay parameterized
  for (const [key, value] of Object.entries(payload)) {
    if (value === undefined) continue;
    values.push(value);
    columns.push(`${key} = $${values.length}`);
  }

  if (payload.total_seats !== undefined) {
    const sold = await getConfirmedTickets(id);
    const available = payload.total_seats - sold;
    if (available < 0) {
      throw new AppError(
        400,
        "total_seats cannot be lower than the number of tickets already sold",
      );
    }
    values.push(available);
    columns.push(`available_seats = $${values.length}`);
  }

  columns.push("updated_at = NOW()");
  values.push(id);
  const result = await pool.query<IEvent>(
    `UPDATE events SET ${columns.join(", ")} WHERE id = $${values.length} RETURNING *`,
    values,
  );
  return result.rows[0]!;
};

const deleteEventFromDB = async (id: number, userId: number) => {
  await findOwnedEvent(id, userId);

  // Deletes only when no confirmed bookings exist, in one statement
  const result = await pool.query(
    `DELETE FROM events e
     WHERE e.id = $1
       AND NOT EXISTS (
         SELECT 1 FROM bookings b WHERE b.event_id = e.id AND b.status = 'confirmed'
       )
     RETURNING e.id`,
    [id],
  );
  if (result.rowCount === 0) {
    throw new AppError(
      400,
      "Cannot delete an event that has confirmed bookings",
    );
  }
};

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventInDB,
  deleteEventFromDB,
};
