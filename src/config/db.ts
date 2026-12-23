import { MongoClient, type Db } from 'mongodb';

let client: MongoClient | null = null;
let db: Db | null = null;

export const EVENTS_COLLECTION = 'events';
export const BOOKINGS_COLLECTION = 'bookings';

export async function connectDB(): Promise<Db> {
  if (db) {
    return db;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }

  const dbName = process.env.DB_NAME || 'event_booking';

  client = new MongoClient(uri);
  await client.connect();
  db = client.db(dbName);

  // Enforce unique booking per (event, email) at the database level
  await db
    .collection(BOOKINGS_COLLECTION)
    .createIndex({ event: 1, email: 1 }, { unique: true, name: 'unique_event_email' });

  // Index events by date for efficient listing
  await db
    .collection(EVENTS_COLLECTION)
    .createIndex({ date: 1 }, { name: 'events_date_idx' });

  console.log(`Connected to MongoDB database: "${dbName}"`);
  return db;
}

export function getDb(): Db {
  if (!db) {
    throw new Error('Database not initialized. Call connectDB() first.');
  }
  return db;
}

export async function closeDB(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    db = null;
    console.log('MongoDB connection closed.');
  }
}
