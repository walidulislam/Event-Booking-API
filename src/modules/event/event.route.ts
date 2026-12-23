import { Router } from 'express';
import { createEventHandler, getAllEventsHandler } from './event.controller.js';

const eventRouter = Router();

eventRouter.post('/', createEventHandler);
eventRouter.get('/', getAllEventsHandler);

export default eventRouter;
