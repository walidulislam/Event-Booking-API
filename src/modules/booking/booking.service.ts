import { ObjectId } from 'mongodb';
import { BOOKINGS_COLLECTION, EVENTS_COLLECTION, getDb } from '../../config/db.js';
import { AppError } from '../../utils/errors.js';
import type { EventDocument } from '../event/event.interface.js';
import type { BookingDocument, BookingResponse, CreateBookingInput } from './booking.interface.js';

interface MongoErrorWithCode extends Error {
  code?: number;
}

export async function bookEventSeat(input: CreateBookingInput): Promise<BookingResponse> {
  if (!ObjectId.isValid(input.eventId) || new ObjectId(input.eventId).toHexString() !== input.eventId) {
    throw new AppError('Invalid event ID format.', 400);
  }

  const eventObjectId = new ObjectId(input.eventId);
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedName = input.name.trim();

  const db = getDb();
  const eventsCollection = db.collection<EventDocument>(EVENTS_COLLECTION);
  const bookingsCollection = db.collection<BookingDocument>(BOOKINGS_COLLECTION);

  // 1. Verify the event exists
  const existingEvent = await eventsCollection.findOne(
    { _id: eventObjectId },
    { projection: { _id: 1 } }
  );

  if (!existingEvent) {
    throw new AppError('Event not found.', 404);
  }

  // 2. Fast-fail if this email has already booked the event
  const existingBooking = await bookingsCollection.findOne(
    { event: eventObjectId, email: normalizedEmail },
    { projection: { _id: 1 } }
  );

  if (existingBooking) {
    throw new AppError('You have already booked this event with this email.', 409);
  }

  // 3. Atomically reserve one seat only if bookedSeats < totalSeats
  const updatedEvent = await eventsCollection.findOneAndUpdate(
    {
      _id: eventObjectId,
      $expr: { $lt: ['$bookedSeats', '$totalSeats'] },
    },
    { $inc: { bookedSeats: 1 } },
    { returnDocument: 'after' }
  );

  if (!updatedEvent) {
    throw new AppError('All seats for this event are already booked.', 409);
  }

  // 4. Insert the booking (enforced by unique compound index { event: 1, email: 1 })
  const newBooking: BookingDocument = {
    event: eventObjectId,
    name: normalizedName,
    email: normalizedEmail,
    createdAt: new Date(),
  };

  try {
    const result = await bookingsCollection.insertOne(newBooking);

    return {
      _id: result.insertedId.toHexString(),
      event: eventObjectId.toHexString(),
      name: newBooking.name,
      email: newBooking.email,
      createdAt: newBooking.createdAt.toISOString(),
      remainingSeats: Math.max(0, updatedEvent.totalSeats - updatedEvent.bookedSeats),
    };
  } catch (error) {
    // Compensating atomic rollback so the reserved seat is immediately released
    await eventsCollection.updateOne(
      { _id: eventObjectId, bookedSeats: { $gt: 0 } },
      { $inc: { bookedSeats: -1 } }
    );

    const mongoErr = error as MongoErrorWithCode;
    if (mongoErr.code === 11000) {
      throw new AppError('You have already booked this event with this email.', 409);
    }

    throw error;
  }
}
