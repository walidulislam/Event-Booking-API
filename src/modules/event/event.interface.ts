import type { ObjectId } from 'mongodb';

export interface EventDocument {
  _id?: ObjectId;
  title: string;
  date: Date;
  totalSeats: number;
  bookedSeats: number;
  createdAt: Date;
}

export interface CreateEventInput {
  title: string;
  date: Date;
  totalSeats: number;
}

export interface EventResponse {
  _id: string;
  title: string;
  date: string;
  totalSeats: number;
  bookedSeats: number;
  availableSeats: number;
  createdAt: string;
}
