import { Router } from 'express';
import * as contacts from '../controllers/contact.controller.js';
import { asyncHandler } from '../utils/async-handler.js';
import { validate } from '../middleware/validate.js';
import { contactQuerySchema, createContactSchema, updateContactSchema } from '../validators/contact.js';
import { idParamSchema } from '../validators/common.js';

const router = Router();

router.get('/', validate(contactQuerySchema, 'query'), asyncHandler(contacts.list));
router.get('/options', asyncHandler(contacts.options));
router.get('/:id', validate(idParamSchema, 'params'), asyncHandler(contacts.get));
router.post('/', validate(createContactSchema), asyncHandler(contacts.create));
router.patch('/:id', validate(idParamSchema, 'params'), validate(updateContactSchema), asyncHandler(contacts.update));
router.delete('/:id', validate(idParamSchema, 'params'), asyncHandler(contacts.remove));

export default router;
