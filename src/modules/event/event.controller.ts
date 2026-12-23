import type { Request, Response } from 'express';
import { AppError } from '../../utils/errors.js';
import { sendSuccess } from '../../utils/response.js';
import { createEvent, getAllEvents } from './event.service.js';

export async function createEventHandler(req: Request, res: Response): Promise<void> {
  const body = req.body as Record<string, unknown> | undefined;

  if (!body || typeof body !== 'object') {
    throw new AppError('Request body is required.', 400);
  }

  const { title, date, totalSeats } = body;

  if (typeof title !== 'string' || title.trim().length === 0) {
    throw new AppError('title is required and must be a non-empty string.', 400);
  }

  if (date === undefined || date === null || (typeof date !== 'string' && typeof date !== 'number')) {
    throw new AppError('date is required and must be a valid date.', 400);
  }

  if (typeof date === 'string' && date.trim().length === 0) {
    throw new AppError('date is required and must be a valid date.', 400);
  }

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new AppError('date must be a valid ISO date string or timestamp.', 400);
  }

  if (
    typeof totalSeats !== 'number' ||
    !Number.isInteger(totalSeats) ||
    !Number.isFinite(totalSeats) ||
    totalSeats <= 0
  ) {
    throw new AppError('totalSeats is required and must be a positive integer.', 400);
  }

  const event = await createEvent({
    title: title.trim(),
    date: parsedDate,
    totalSeats,
  });

  sendSuccess(res, 201, 'Event created successfully.', event);
}

export async function getAllEventsHandler(_req: Request, res: Response): Promise<void> {
  const events = await getAllEvents();
  sendSuccess(res, 200, 'Events fetched successfully.', events);
}
