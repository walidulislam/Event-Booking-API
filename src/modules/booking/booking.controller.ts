import type { Request, Response } from 'express';
import { AppError } from '../../utils/errors.js';
import { sendSuccess } from '../../utils/response.js';
import { bookEventSeat } from './booking.service.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function bookEventHandler(req: Request, res: Response): Promise<void> {
  const { id } = req.params;

  if (typeof id !== 'string' || id.trim().length === 0) {
    throw new AppError('Event ID is required.', 400);
  }

  const body = req.body as Record<string, unknown> | undefined;

  if (!body || typeof body !== 'object') {
    throw new AppError('Request body is required.', 400);
  }

  const { name, email } = body;

  if (typeof name !== 'string' || name.trim().length === 0) {
    throw new AppError('name is required and must be a non-empty string.', 400);
  }

  if (typeof email !== 'string' || email.trim().length === 0) {
    throw new AppError('email is required and must be a non-empty string.', 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw new AppError('Please provide a valid email address.', 400);
  }

  const booking = await bookEventSeat({
    eventId: id.trim(),
    name: name.trim(),
    email: normalizedEmail,
  });

  sendSuccess(res, 201, 'Seat booked successfully.', booking);
}
