import { Router } from 'express';
import { notificationsController } from '../controllers/notifications.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/rbac.middleware';

const router = Router();

router.get('/', authenticate, requireRoles('SuperAdmin', 'BookingAdmin', 'SupportAdmin'), notificationsController.list);
router.post('/:id/retry', authenticate, requireRoles('SuperAdmin', 'SupportAdmin'), notificationsController.retry);

export default router;
