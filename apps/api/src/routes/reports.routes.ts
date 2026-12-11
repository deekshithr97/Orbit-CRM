import { Router } from 'express';
import * as report from '../controllers/report.controller.js';
import { asyncHandler } from '../utils/async-handler.js';

const router = Router();

router.get('/:type', asyncHandler(report.get));
router.get('/:type/export', asyncHandler(report.exportCsv));

export default router;
