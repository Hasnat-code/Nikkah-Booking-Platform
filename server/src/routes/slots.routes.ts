import { Router } from 'express';
import { slotsController } from '../controllers/slots.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/rbac.middleware';
import { validate } from '../middlewares/validate.middleware';
import { availabilityQuerySchema, blockSlotSchema } from '../validators/slot.validator';

const router = Router();

router.get('/availability', validate(availabilityQuerySchema, 'query'), slotsController.getAvailability);
router.get('/block', authenticate, requireRoles('SuperAdmin', 'BookingAdmin'), slotsController.listBlocked);
router.post('/block', authenticate, requireRoles('SuperAdmin', 'BookingAdmin'), validate(blockSlotSchema), slotsController.blockSlot);
router.delete('/block/:id', authenticate, requireRoles('SuperAdmin', 'BookingAdmin'), slotsController.unblockSlot);

export default router;
