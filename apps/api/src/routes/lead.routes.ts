import { Router } from 'express';
import * as leads from '../controllers/lead.controller.js';
import { asyncHandler } from '../utils/async-handler.js';
import { validate } from '../middleware/validate.js';
import { convertLeadSchema, createLeadSchema, leadQuerySchema, updateLeadSchema } from '../validators/lead.js';
import { idParamSchema } from '../validators/common.js';

const router = Router();

router.get('/', validate(leadQuerySchema, 'query'), asyncHandler(leads.list));
router.get('/options', asyncHandler(leads.options));
router.get('/:id', validate(idParamSchema, 'params'), asyncHandler(leads.get));
router.post('/', validate(createLeadSchema), asyncHandler(leads.create));
router.patch('/:id', validate(idParamSchema, 'params'), validate(updateLeadSchema), asyncHandler(leads.update));
router.delete('/:id', validate(idParamSchema, 'params'), asyncHandler(leads.remove));
router.post('/:id/convert', validate(idParamSchema, 'params'), validate(convertLeadSchema), asyncHandler(leads.convert));

export default router;
