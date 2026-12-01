import type { z } from "zod";
import { pool } from "../../config/db";
import type { IBooking } from "../../types";
import AppError from "../../utils/AppError";
import type { createBookingSchema } from "./booking.validation";


type CreatePayload = z.infer<typeof createBookingSchema>;

const createBookingIntoDB = async (
  payload: CreatePayload,
  userId: number
) => {
  const { event_id, tickets_booked } = payload;


  const eventResult = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [event_id]
  );

  const event = eventResult.rows[0];

  if (!event) throw new AppError(404, "Event not found");

  if (event.organizer_id === userId) {
    throw new AppError(403, "Cannot book your own event");
  }

  if (new Date(event.date).getTime() <= Date.now()) {
    throw new AppError(400, "Event has already passed");
  }

  if (event.available_seats < tickets_booked) {
    throw new AppError(400, "Insufficient available seats");
  }

 
  await pool.query(
    `UPDATE events
     SET available_seats = available_seats - $1,
         updated_at = NOW()
     WHERE id = $2`,
    [tickets_booked, event_id]
  );

 
  const result = await pool.query<IBooking>(
    `INSERT INTO bookings
     (event_id, attendee_id, tickets_booked, total_price, status)
     VALUES ($1, $2, $3, $4, 'confirmed')
     RETURNING *`,
    [event_id, userId, tickets_booked, event.price * tickets_booked]
  );

  return result.rows[0];
};


const getUserBookingsFromDB = async (userId: number) => {
  const result = await pool.query(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title AS event_title, e.date AS event_date,
            e.location AS event_location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [userId],
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const cancelBookingInDB = async (bookingId: number, userId: number) => {
  // One statement: cancels the booking and returns its seats, only if it is the user's, still confirmed, and the event has not started
  const result = await pool.query<IBooking>(
    `WITH cancelled AS (
       UPDATE bookings b
       SET status = 'cancelled', updated_at = NOW()
       FROM events e
       WHERE b.id = $1 AND b.attendee_id = $2 AND b.status = 'confirmed'
         AND e.id = b.event_id AND e.date > NOW()
       RETURNING b.*
     ),
     restored AS (
       UPDATE events e
       SET available_seats = e.available_seats + c.tickets_booked, updated_at = NOW()
       FROM cancelled c
       WHERE e.id = c.event_id
       RETURNING e.id
     )
     SELECT * FROM cancelled`,
    [bookingId, userId],
  );
  if (result.rows[0]) return result.rows[0];

  const found = await pool.query<IBooking & { event_date: Date }>(
    `SELECT b.*, e.date AS event_date
     FROM bookings b JOIN events e ON e.id = b.event_id
     WHERE b.id = $1`,
    [bookingId],
  );
  const booking = found.rows[0];
  if (!booking) throw new AppError(404, "Booking not found");
  if (booking.attendee_id !== userId) {
    throw new AppError(403, "You can only cancel your own bookings");
  }
  if (booking.status === "cancelled") {
    throw new AppError(409, "Booking is already cancelled");
  }
  throw new AppError(400, "Cannot cancel a booking for an event that has already started");
};


export const bookingService = {
  createBookingIntoDB,
  getUserBookingsFromDB,
  cancelBookingInDB,
};
