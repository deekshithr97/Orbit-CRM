import { Router } from 'express';
import authRoutes from './auth.routes.js';
import contactRoutes from './contact.routes.js';
import companyRoutes from './company.routes.js';
import leadRoutes from './lead.routes.js';
import dealRoutes from './deal.routes.js';
import taskRoutes from './task.routes.js';
import activityRoutes, { notesRouter } from './activity.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import reportRoutes from './reports.routes.js';
import userRoutes from './user.routes.js';
import settingsRoutes from './settings.routes.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/async-handler.js';
import { ok } from '../utils/response.js';
import { getSettings } from '../services/settings.service.js';
import { companyOptions } from '../services/company.service.js';
import { contactOptions } from '../services/contact.service.js';
import { leadOptions } from '../services/lead.service.js';
import { dealOptions } from '../services/deal.service.js';
import { employeeOptions } from '../services/user.service.js';
import { prisma } from '../lib/prisma.js';
import { ApiError } from '../utils/api-error.js';

const router = Router();

router.use('/auth', authRoutes);

router.use(requireAuth);
router.use('/dashboard', dashboardRoutes);
router.use('/contacts', contactRoutes);
router.use('/companies', companyRoutes);
router.use('/leads', leadRoutes);
router.use('/deals', dealRoutes);
router.use('/tasks', taskRoutes);
router.use('/activities', activityRoutes);
router.use('/notes', notesRouter);
router.use('/reports', reportRoutes);
router.use('/users', userRoutes);
router.use('/settings', settingsRoutes);

router.get(
  '/meta/options',
  asyncHandler(async (req, res) => {
    if (!req.user) throw ApiError.unauthorized();
    const [users, companies, contacts, leads, deals, settings, industries] = await Promise.all([
      employeeOptions(req.user),
      companyOptions(req.user),
      contactOptions(req.user),
      leadOptions(req.user),
      dealOptions(req.user),
      getSettings(),
      prisma.company.findMany({ where: { industry: { not: null } }, select: { industry: true }, distinct: ['industry'] }),
    ]);
    ok(res, {
      users,
      companies,
      contacts,
      leads,
      deals,
      settings,
      industries: industries.map((i) => i.industry).filter(Boolean),
    });
  }),
);

export default router;
