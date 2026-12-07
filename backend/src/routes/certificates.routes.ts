import { Router } from 'express';
import { certificatesController } from '../controllers/certificates.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/rbac.middleware';
import { privateUpload } from '../middlewares/upload.middleware';

const router = Router();

router.post(
  '/:applicationId/upload',
  authenticate,
  requireRoles('SuperAdmin', 'BookingAdmin'),
  privateUpload.single('certificate'),
  certificatesController.upload
);
router.get(
  '/:applicationId/download',
  authenticate,
  requireRoles('Applicant', 'SuperAdmin', 'BookingAdmin'),
  certificatesController.download
);

export default router;
