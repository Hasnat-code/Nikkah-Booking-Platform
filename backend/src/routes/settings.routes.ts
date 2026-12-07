import { Router } from 'express';
import { settingsController } from '../controllers/settings.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/rbac.middleware';
import { validate } from '../middlewares/validate.middleware';
import { updateSettingsSchema } from '../validators/settings.validator';

const router = Router();

router.get('/', settingsController.get);
router.patch('/', authenticate, requireRoles('SuperAdmin'), validate(updateSettingsSchema), settingsController.update);

export default router;
