import type { ObjectId } from 'mongodb';

export interface BookingDocument {
  _id?: ObjectId;
  event: ObjectId;
  name: string;
  email: string;
  createdAt: Date;
}

export interface CreateBookingInput {
  eventId: string;
  name: string;
  email: string;
}

export interface BookingResponse {
  _id: string;
  event: string;
  name: string;
  email: string;
  createdAt: string;
  remainingSeats: number;
}
