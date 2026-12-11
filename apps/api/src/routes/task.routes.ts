import { Router } from 'express';
import * as tasks from '../controllers/task.controller.js';
import { asyncHandler } from '../utils/async-handler.js';
import { validate } from '../middleware/validate.js';
import { createTaskSchema, taskQuerySchema, taskStatusSchema, updateTaskSchema } from '../validators/task.js';
import { idParamSchema } from '../validators/common.js';

const router = Router();

router.get('/', validate(taskQuerySchema, 'query'), asyncHandler(tasks.list));
router.get('/stats', asyncHandler(tasks.stats));
router.get('/:id', validate(idParamSchema, 'params'), asyncHandler(tasks.get));
router.post('/', validate(createTaskSchema), asyncHandler(tasks.create));
router.patch('/:id', validate(idParamSchema, 'params'), validate(updateTaskSchema), asyncHandler(tasks.update));
router.patch('/:id/status', validate(idParamSchema, 'params'), validate(taskStatusSchema), asyncHandler(tasks.setStatus));
router.delete('/:id', validate(idParamSchema, 'params'), asyncHandler(tasks.remove));

export default router;
