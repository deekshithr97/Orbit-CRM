import { Router } from 'express';
import * as companies from '../controllers/company.controller.js';
import { asyncHandler } from '../utils/async-handler.js';
import { validate } from '../middleware/validate.js';
import { companyQuerySchema, createCompanySchema, updateCompanySchema } from '../validators/company.js';
import { idParamSchema } from '../validators/common.js';

const router = Router();

router.get('/', validate(companyQuerySchema, 'query'), asyncHandler(companies.list));
router.get('/options', asyncHandler(companies.options));
router.get('/industries', asyncHandler(companies.industries));
router.get('/:id', validate(idParamSchema, 'params'), asyncHandler(companies.get));
router.post('/', validate(createCompanySchema), asyncHandler(companies.create));
router.patch('/:id', validate(idParamSchema, 'params'), validate(updateCompanySchema), asyncHandler(companies.update));
router.delete('/:id', validate(idParamSchema, 'params'), asyncHandler(companies.remove));

export default router;
