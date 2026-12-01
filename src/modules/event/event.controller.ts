import type { Request, Response } from "express";
import sendResponse from "../../utils/sendResponse";
import { parseId, validate } from "../../utils/validate";
import { eventService } from "./event.service";
import {
    createEventSchema,
    searchQuerySchema,
    updateEventSchema,
} from "./event.validation";

const createEvent = async (req: Request, res: Response) => {
  const payload = validate(createEventSchema, req.body);
  const event = await eventService.createEventIntoDB(payload, req.user!.id);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Event created successfully",
    data: event,
  });
};

const getAllEvents = async (req: Request, res: Response) => {
  const { search } = validate(searchQuerySchema, req.query);
  const events = await eventService.getAllEventsFromDB(search);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Events retrieved successfully",
    data: events,
  });
};

const getSingleEvent = async (req: Request, res: Response) => {
  const event = await eventService.getSingleEventFromDB(parseId(req.params.id));

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Event retrieved successfully",
    data: event,
  });
};

const updateEvent = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  const payload = validate(updateEventSchema, req.body);
  const event = await eventService.updateEventInDB(id, req.user!.id, payload);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Event updated successfully",
    data: event,
  });
};

const deleteEvent = async (req: Request, res: Response) => {
  await eventService.deleteEventFromDB(parseId(req.params.id), req.user!.id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
};

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
