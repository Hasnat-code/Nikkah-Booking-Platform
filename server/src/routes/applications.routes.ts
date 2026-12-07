import { Router } from 'express';
import { applicationsController } from '../controllers/applications.controller';
import { authenticate, optionalAuth } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/rbac.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  ceremonyStatusSchema,
  createApplicationSchema,
  rescheduleApplicationSchema,
  reviewApplicationSchema,
  updateApplicationSchema
} from '../validators/application.validator';

const router = Router();

router.post('/', optionalAuth, validate(createApplicationSchema), applicationsController.create);
router.get('/track/:code', applicationsController.trackByCode);
router.get(
  '/',
  authenticate,
  requireRoles('Applicant', 'SuperAdmin', 'BookingAdmin', 'FinanceAdmin', 'DocumentAdmin', 'SupportAdmin'),
  applicationsController.list
);
router.get(
  '/:id',
  authenticate,
  requireRoles('Applicant', 'SuperAdmin', 'BookingAdmin', 'FinanceAdmin', 'DocumentAdmin', 'SupportAdmin'),
  applicationsController.getById
);
router.patch(
  '/:id',
  authenticate,
  requireRoles('Applicant', 'SuperAdmin', 'BookingAdmin'),
  validate(updateApplicationSchema),
  applicationsController.update
);
router.post(
  '/:id/review',
  authenticate,
  requireRoles('SuperAdmin', 'BookingAdmin'),
  validate(reviewApplicationSchema),
  applicationsController.review
);
router.post(
  '/:id/reschedule',
  authenticate,
  requireRoles('Applicant', 'SuperAdmin', 'BookingAdmin'),
  validate(rescheduleApplicationSchema),
  applicationsController.reschedule
);
router.post(
  '/:id/ceremony-status',
  authenticate,
  requireRoles('SuperAdmin', 'BookingAdmin'),
  validate(ceremonyStatusSchema),
  applicationsController.updateCeremonyStatus
);

export default router;
