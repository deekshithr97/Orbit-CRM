import { Router } from 'express';
import * as activities from '../controllers/activity.controller.js';
import { asyncHandler } from '../utils/async-handler.js';
import { validate } from '../middleware/validate.js';
import { activityQuerySchema, createActivitySchema, updateActivitySchema } from '../validators/activity.js';
import { idParamSchema, noteSchema } from '../validators/common.js';

const router = Router();

router.get('/', validate(activityQuerySchema, 'query'), asyncHandler(activities.list));
router.post('/', validate(createActivitySchema), asyncHandler(activities.create));
router.patch('/:id', validate(idParamSchema, 'params'), validate(updateActivitySchema), asyncHandler(activities.update));
router.delete('/:id', validate(idParamSchema, 'params'), asyncHandler(activities.remove));

export const notesRouter = Router();
notesRouter.post('/', validate(noteSchema), asyncHandler(activities.createNote));
notesRouter.delete('/:id', validate(idParamSchema, 'params'), asyncHandler(activities.deleteNote));

export default router;
