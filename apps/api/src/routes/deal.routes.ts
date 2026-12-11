import { Router } from 'express';
import * as deals from '../controllers/deal.controller.js';
import { asyncHandler } from '../utils/async-handler.js';
import { validate } from '../middleware/validate.js';
import { createDealSchema, dealQuerySchema, stageChangeSchema, updateDealSchema } from '../validators/deal.js';
import { idParamSchema } from '../validators/common.js';

const router = Router();

router.get('/', validate(dealQuerySchema, 'query'), asyncHandler(deals.list));
router.get('/options', asyncHandler(deals.options));
router.get('/pipeline', asyncHandler(deals.pipeline));
router.get('/:id', validate(idParamSchema, 'params'), asyncHandler(deals.get));
router.post('/', validate(createDealSchema), asyncHandler(deals.create));
router.patch('/:id', validate(idParamSchema, 'params'), validate(updateDealSchema), asyncHandler(deals.update));
router.patch('/:id/stage', validate(idParamSchema, 'params'), validate(stageChangeSchema), asyncHandler(deals.changeStage));
router.delete('/:id', validate(idParamSchema, 'params'), asyncHandler(deals.remove));

export default router;
