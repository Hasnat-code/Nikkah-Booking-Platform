import { Router } from 'express';
import { reportsController } from '../controllers/reports.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/rbac.middleware';

export const auditRouter = Router();
auditRouter.get(
  '/:applicationId',
  authenticate,
  requireRoles('SuperAdmin', 'BookingAdmin', 'FinanceAdmin', 'DocumentAdmin', 'SupportAdmin'),
  reportsController.auditByApplication
);

const router = Router();
router.get('/summary', authenticate, requireRoles('SuperAdmin', 'BookingAdmin', 'FinanceAdmin'), reportsController.summary);
router.get('/export', authenticate, requireRoles('SuperAdmin', 'FinanceAdmin'), reportsController.exportReport);

export default router;
