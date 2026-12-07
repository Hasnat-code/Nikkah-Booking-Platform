import { Router } from 'express';
import { documentsController } from '../controllers/documents.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/rbac.middleware';
import { privateUpload } from '../middlewares/upload.middleware';
import { validate } from '../middlewares/validate.middleware';
import { documentUploadParamsSchema, reviewDocumentSchema } from '../validators/document.validator';

const router = Router();

router.get('/file', documentsController.downloadBySignedToken);
router.get(
  '/:documentId/signed-url',
  authenticate,
  requireRoles('Applicant', 'SuperAdmin', 'DocumentAdmin'),
  documentsController.getSignedUrl
);
router.get(
  '/:applicationId',
  authenticate,
  requireRoles('Applicant', 'SuperAdmin', 'DocumentAdmin'),
  documentsController.list
);
router.post(
  '/:applicationId/:personRole',
  authenticate,
  requireRoles('Applicant', 'SuperAdmin', 'DocumentAdmin'),
  validate(documentUploadParamsSchema, 'params'),
  privateUpload.fields([
    { name: 'front', maxCount: 1 },
    { name: 'back', maxCount: 1 },
    { name: 'file', maxCount: 1 }
  ]),
  documentsController.upload
);
router.post(
  '/:documentId/review',
  authenticate,
  requireRoles('SuperAdmin', 'DocumentAdmin'),
  validate(reviewDocumentSchema),
  documentsController.review
);

export default router;
