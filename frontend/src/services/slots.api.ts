import { SlotAvailabilityItem } from '../types/nikah.types';
import { apiClient } from './apiClient';

export interface AvailabilityPayload {
  date: string;
  minAdvanceDays: number;
  meetsAdvanceRule: boolean;
  slots: SlotAvailabilityItem[];
}

export const slotsApi = {
  async getAvailability(date: string): Promise<AvailabilityPayload> {
    const res = await apiClient.get('/slots/availability', { params: { date } });
    return res.data.data as AvailabilityPayload;
  },

  async listBlocked(date?: string) {
    const res = await apiClient.get('/slots/block', { params: date ? { date } : undefined });
    return res.data.data.blocks as Array<{
      _id: string;
      date: string;
      startTime?: string;
      fullDay: boolean;
      reason: string;
    }>;
  },

  async blockSlot(input: {
    date: string;
    startTime?: string;
    fullDay?: boolean;
    reason: string;
  }) {
    const res = await apiClient.post('/slots/block', input);
    return res.data.data.block;
  },

  async unblockSlot(blockId: string) {
    await apiClient.delete(`/slots/block/${blockId}`);
  }
};
