import { EscalationEntry, IntegrationsStatusPayload } from '../types/nikah.types';
import { apiClient } from './apiClient';

export const adminApi = {
  async getSummary(startDate?: string, endDate?: string) {
    const res = await apiClient.get('/reports/summary', {
      params: { startDate, endDate }
    });
    return res.data.data as {
      totalApplications: number;
      statusCounts: Record<string, number>;
      verifiedPaymentsCount: number;
      totalCollectedPkr: number;
      openEscalations: number;
    };
  },

  async exportReport(format: 'csv' | 'pdf' = 'csv'): Promise<Blob> {
    const res = await apiClient.get('/reports/export', {
      params: { format },
      responseType: 'blob'
    });
    return res.data as Blob;
  },

  async listEscalations(): Promise<EscalationEntry[]> {
    const res = await apiClient.get('/chatbot/escalations');
    return res.data.data.escalations as EscalationEntry[];
  },

  async resolveEscalation(id: string) {
    const res = await apiClient.patch(`/chatbot/escalations/${id}/resolve`, {});
    return res.data.data.escalation as EscalationEntry;
  },

  async listNotifications() {
    const res = await apiClient.get('/notifications');
    return res.data.data.notifications as Array<{
      _id: string;
      channel: string;
      recipient: string;
      templateKey: string;
      status: string;
      createdAt: string;
    }>;
  },

  async getSettings() {
    const res = await apiClient.get('/settings');
    return res.data.data.settings as {
      bookingFeePkr: number;
      minAdvanceDays: number;
      maxGuests: number;
      operatingHoursStart: string;
      operatingHoursEnd: string;
    };
  },

  async updateSettings(updates: { minAdvanceDays?: number }) {
    const res = await apiClient.patch('/settings', updates);
    return res.data.data.settings;
  },

  async getIntegrationsStatus(): Promise<IntegrationsStatusPayload> {
    const res = await apiClient.get('/integrations/status');
    return res.data.data as IntegrationsStatusPayload;
  },

  async testIntegrationProvider(provider: 'chatwoot' | 'n8n' | 'vchat' | 'email') {
    const res = await apiClient.post(`/integrations/test/${provider}`);
    return res.data.data;
  }
};
