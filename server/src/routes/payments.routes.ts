import { Router } from 'express';
import { paymentsController } from '../controllers/payments.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/rbac.middleware';
import { privateUpload } from '../middlewares/upload.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  cashPaymentSchema,
  rejectPaymentSchema,
  submitPaymentProofSchema
} from '../validators/payment.validator';

const router = Router();

router.get('/', authenticate, requireRoles('SuperAdmin', 'FinanceAdmin'), paymentsController.listQueue);
router.post(
  '/:applicationId/proof',
  authenticate,
  requireRoles('Applicant', 'SuperAdmin', 'FinanceAdmin'),
  privateUpload.single('proof'),
  validate(submitPaymentProofSchema),
  paymentsController.submitProof
);
router.post(
  '/:paymentId/verify',
  authenticate,
  requireRoles('SuperAdmin', 'FinanceAdmin'),
  paymentsController.verify
);
router.post(
  '/:paymentId/reject',
  authenticate,
  requireRoles('SuperAdmin', 'FinanceAdmin'),
  validate(rejectPaymentSchema),
  paymentsController.reject
);
router.post(
  '/:applicationId/cash',
  authenticate,
  requireRoles('SuperAdmin', 'FinanceAdmin'),
  validate(cashPaymentSchema),
  paymentsController.recordCash
);

export default router;
