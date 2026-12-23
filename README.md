# Event Booking REST API

A clean, production-ready REST API for creating events, listing events, and booking seats safely with **duplicate prevention** and **atomic concurrency control**.

Built with **Node.js**, **Express.js**, **TypeScript**, and the **native MongoDB driver** (no Mongoose).

## Features

- Create events with strict input validation (`title`, `date`, `totalSeats`).
- Fetch all events sorted by date, including `bookedSeats` and `availableSeats`.
- Book a single seat for an event (`POST /api/events/:id/book`).
- Prevent duplicate bookings for the same event and email (case-insensitive, trimmed).
- Prevent overbooking beyond `totalSeats`, even under simultaneous concurrent requests.
- Validate MongoDB `ObjectId` format, email format, required fields, and malformed JSON bodies.
- Standardized JSON responses and centralized error handling.
- Graceful shutdown for server and MongoDB client connections.

## Technology Stack

- **Runtime:** Node.js
- **Framework:** Express.js v5
- **Language:** TypeScript
- **Database:** MongoDB (Native Driver `mongodb`)
- **Environment:** `dotenv`
- **Dev Runner:** `tsx`

## Folder Structure

```text
src/
  config/
    db.ts                   # MongoDB connection, index setup, and graceful close
  modules/
    event/
      event.interface.ts    # Event types and response interfaces
      event.controller.ts   # Request validation and HTTP handlers
      event.service.ts      # MongoDB queries for events
      event.route.ts        # Event route definitions
    booking/
      booking.interface.ts  # Booking types and response interfaces
      booking.controller.ts # Request validation and HTTP handler
      booking.service.ts    # Atomic booking logic and rollback
      booking.route.ts      # Booking route definitions
  middlewares/
    errorHandler.ts         # 404 and global error handling middleware
  utils/
    errors.ts               # Custom AppError class
    response.ts             # Standardized JSON response helpers
  app.ts                    # Express app configuration and route mounting
  server.ts                 # Entry point, DB connection, graceful shutdown
.env.example
.gitignore
package.json
tsconfig.json
README.md
```

## How Race Conditions Are Prevented

Concurrent seat booking is protected at **two levels** without requiring multi-document transactions (works on both standalone MongoDB and Atlas):

1. **Atomic seat reservation (`findOneAndUpdate`):**
   A seat is reserved only when `bookedSeats < totalSeats` in a single atomic document operation:
   ```ts
   eventsCollection.findOneAndUpdate(
     { _id: eventObjectId, $expr: { $lt: ['$bookedSeats', '$totalSeats'] } },
     { $inc: { bookedSeats: 1 } },
     { returnDocument: 'after' }
   );
   ```
   MongoDB serializes writes on the same event document, so simultaneous requests can never exceed `totalSeats`.

2. **Unique compound index (`bookings` collection):**
   A unique index on `{ event: 1, email: 1 }` prevents the same email from booking the same event twice. If a concurrent duplicate request fails with MongoDB error `11000`, the reserved seat is immediately released with an atomic compensating decrement (`$inc: { bookedSeats: -1 }`).

## Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/walidulislam/Event-Booking-API.git
   cd Event-Booking-API
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create your `.env` file from `.env.example`:
   ```bash
   cp .env.example .env
   ```

## Environment Variables

Configure the following variables in `.env`:

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | Port the HTTP server listens on | `5000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017` |
| `DB_NAME` | Database name | `event_booking` |

> Never commit your `.env` file. It is already listed in `.gitignore`.

## Running Locally

- **Development (watch mode):**
  ```bash
  npm run dev
  ```
- **Type-check:**
  ```bash
  npm run typecheck
  ```
- **Production build:**
  ```bash
  npm run build
  ```
- **Start production build:**
  ```bash
  npm start
  ```

## API Endpoints

### 1. Health Check

`GET /api/health`

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Event Booking API is running.",
  "data": {
    "status": "ok"
  }
}
```

### 2. Create Event

`POST /api/events`

**Request Body:**
```json
{
  "title": "Node.js Backend Workshop",
  "date": "2026-12-30T14:00:00.000Z",
  "totalSeats": 50
}
```

**Validation Rules:**
- `title`: required, non-empty string
- `date`: required, valid ISO date string or timestamp
- `totalSeats`: required, positive integer (`> 0`)

**Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Event created successfully.",
  "data": {
    "_id": "67698abc1234567890abcdef",
    "title": "Node.js Backend Workshop",
    "date": "2026-12-30T14:00:00.000Z",
    "totalSeats": 50,
    "bookedSeats": 0,
    "availableSeats": 50,
    "createdAt": "2026-12-23T10:00:00.000Z"
  }
}
```

### 3. Get All Events

`GET /api/events`

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Events fetched successfully.",
  "data": [
    {
      "_id": "67698abc1234567890abcdef",
      "title": "Node.js Backend Workshop",
      "date": "2026-12-30T14:00:00.000Z",
      "totalSeats": 50,
      "bookedSeats": 1,
      "availableSeats": 49,
      "createdAt": "2026-12-23T10:00:00.000Z"
    }
  ]
}
```

### 4. Book a Seat

`POST /api/events/:id/book`

**Request Body:**
```json
{
  "name": "Alice Rahman",
  "email": "alice@example.com"
}
```

**Validation Rules:**
- `:id`: valid 24-character MongoDB `ObjectId`
- `name`: required, non-empty string
- `email`: required, valid email address (trimmed and lowercased)

**Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Seat booked successfully.",
  "data": {
    "_id": "67698def1234567890abcdef",
    "event": "67698abc1234567890abcdef",
    "name": "Alice Rahman",
    "email": "alice@example.com",
    "createdAt": "2026-12-23T10:05:00.000Z",
    "remainingSeats": 49
  }
}
```

## Error Handling & Status Codes

All error responses follow a consistent format:

```json
{
  "success": false,
  "message": "Descriptive error message."
}
```

| Status Code | Meaning |
| --- | --- |
| `200` | Request succeeded (`GET /api/events`, `GET /api/health`) |
| `201` | Resource created (`POST /api/events`, `POST /api/events/:id/book`) |
| `400` | Invalid input, missing field, invalid email, invalid `ObjectId`, or malformed JSON |
| `404` | Event not found or route does not exist |
| `409` | Duplicate booking for the same event/email, or all seats are full |
| `500` | Unexpected internal server error |

## License

ISC
