import type { WithId } from 'mongodb';
import { EVENTS_COLLECTION, getDb } from '../../config/db.js';
import type { CreateEventInput, EventDocument, EventResponse } from './event.interface.js';

function formatEvent(event: WithId<EventDocument>): EventResponse {
  return {
    _id: event._id.toHexString(),
    title: event.title,
    date: event.date.toISOString(),
    totalSeats: event.totalSeats,
    bookedSeats: event.bookedSeats,
    availableSeats: Math.max(0, event.totalSeats - event.bookedSeats),
    createdAt: event.createdAt.toISOString(),
  };
}

export async function createEvent(input: CreateEventInput): Promise<EventResponse> {
  const collection = getDb().collection<EventDocument>(EVENTS_COLLECTION);

  const newEvent: EventDocument = {
    title: input.title,
    date: input.date,
    totalSeats: input.totalSeats,
    bookedSeats: 0,
    createdAt: new Date(),
  };

  const result = await collection.insertOne(newEvent);

  return formatEvent({
    ...newEvent,
    _id: result.insertedId,
  });
}

export async function getAllEvents(): Promise<EventResponse[]> {
  const collection = getDb().collection<EventDocument>(EVENTS_COLLECTION);
  const events = await collection.find().sort({ date: 1 }).toArray();
  return events.map(formatEvent);
}
