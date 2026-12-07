import { Router } from 'express';
import authRoutes from './auth.routes';
import slotsRoutes from './slots.routes';
import applicationsRoutes from './applications.routes';
import paymentsRoutes from './payments.routes';
import documentsRoutes from './documents.routes';
import receiptsRoutes from './receipts.routes';
import certificatesRoutes from './certificates.routes';
import notificationsRoutes from './notifications.routes';
import chatbotRoutes, { faqRouter } from './chatbot.routes';
import reportsRoutes, { auditRouter } from './reports.routes';
import settingsRoutes from './settings.routes';
import integrationsRoutes from './integrations.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/slots', slotsRoutes);
router.use('/applications', applicationsRoutes);
router.use('/payments', paymentsRoutes);
router.use('/documents', documentsRoutes);
router.use('/receipts', receiptsRoutes);
router.use('/certificates', certificatesRoutes);
router.use('/notifications', notificationsRoutes);
router.use('/faqs', faqRouter);
router.use('/chatbot', chatbotRoutes);
router.use('/reports', reportsRoutes);
router.use('/audit', auditRouter);
router.use('/settings', settingsRoutes);
router.use('/integrations', integrationsRoutes);

export default router;
