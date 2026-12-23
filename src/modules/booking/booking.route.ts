import { Router } from 'express';
import { bookEventHandler } from './booking.controller.js';

const bookingRouter = Router();

bookingRouter.post('/:id/book', bookEventHandler);

export default bookingRouter;
