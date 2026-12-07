import { Router } from 'express';
import { receiptsController } from '../controllers/receipts.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/rbac.middleware';

const router = Router();

router.get('/verify/:qrToken', receiptsController.verifyQr);
router.get(
  '/:applicationId/meta',
  authenticate,
  requireRoles('Applicant', 'SuperAdmin', 'BookingAdmin', 'FinanceAdmin'),
  receiptsController.getMeta
);
router.get(
  '/:applicationId/pdf',
  authenticate,
  requireRoles('Applicant', 'SuperAdmin', 'BookingAdmin', 'FinanceAdmin'),
  receiptsController.downloadPdf
);

export default router;
