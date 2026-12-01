import type { Request, Response } from "express";
import AppError from "../../utils/AppError";
import sendResponse from "../../utils/sendResponse";
import { parseId, validate } from "../../utils/validate";
import { bookingService } from "./booking.service";
import { createBookingSchema } from "./booking.validation";

const createBooking = async (req: Request, res: Response) => {
  const payload = validate(createBookingSchema, req.body);
  const booking = await bookingService.createBookingIntoDB(
    payload,
    req.user!.id,
  );
  if (!booking) {
    throw new AppError(404, "Booking not found");
  }
  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Tickets booked successfully",
    data: booking,
  });
};

const getUserBookings = async (req: Request, res: Response) => {
  const bookings = await bookingService.getUserBookingsFromDB(req.user!.id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
};

const cancelBooking = async (req: Request, res: Response) => {
  const booking = await bookingService.cancelBookingInDB(
    parseId(req.params.id),
    req.user!.id,
  );

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Booking cancelled successfully",
    data: booking,
  });
};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
