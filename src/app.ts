import express, { type Application, type Request, type Response } from 'express';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import bookingRouter from './modules/booking/booking.route.js';
import eventRouter from './modules/event/event.route.js';
import { sendSuccess } from './utils/response.js';

const app: Application = express();

app.use(express.json());

app.get('/api/health', (_req: Request, res: Response) => {
  sendSuccess(res, 200, 'Event Booking API is running.', { status: 'ok' });
});

app.use('/api/events', eventRouter);
app.use('/api/events', bookingRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
