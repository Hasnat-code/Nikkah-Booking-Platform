import {
  ApplicationRecord,
  DocumentChecklistItem,
  HistoryEntry,
  PaymentRecord
} from '../types/nikah.types';
import { apiClient } from './apiClient';

export interface CreateApplicationInput {
  applicantName: string;
  cnic: string;
  address: string;
  residencyType: 'Resident' | 'NonResident';
  guestCount: number;
  slotDate: string;
  slotStartTime: string;
  mobileNumber: string;
  email: string;
  brideName: string;
  groomName: string;
  brideMaritalStatus: 'Unmarried' | 'Divorced' | 'Widowed';
  groomMaritalStatus: 'Unmarried' | 'Divorced' | 'Widowed';
  recommendedBy?: string;
  digitalSignature: string;
  digitalConsentAccepted: true;
}

export interface TrackApplicationResponse {
  application: ApplicationRecord;
  payment: PaymentRecord | null;
  documents: DocumentChecklistItem[];
  history: HistoryEntry[];
}

export const bookingsApi = {
  async create(input: CreateApplicationInput): Promise<ApplicationRecord> {
    const res = await apiClient.post('/applications', input);
    return res.data.data.application as ApplicationRecord;
  },

  async listMineOrAll(status?: string): Promise<ApplicationRecord[]> {
    const res = await apiClient.get('/applications', {
      params: status ? { status } : undefined
    });
    return res.data.data.applications as ApplicationRecord[];
  },

  async trackByCode(code: string): Promise<TrackApplicationResponse> {
    const res = await apiClient.get(`/applications/track/${encodeURIComponent(code)}`);
    return res.data.data as TrackApplicationResponse;
  },

  async getById(id: string): Promise<TrackApplicationResponse> {
    const res = await apiClient.get(`/applications/${id}`);
    return res.data.data as TrackApplicationResponse;
  },

  async review(
    id: string,
    decision: 'approve' | 'reject' | 'request_changes',
    reason?: string
  ): Promise<ApplicationRecord> {
    const res = await apiClient.post(`/applications/${id}/review`, { decision, reason });
    return res.data.data.application as ApplicationRecord;
  },

  async ceremonyStatus(
    id: string,
    action: 'arrived' | 'conducted' | 'no_show' | 'cancel',
    reason?: string
  ): Promise<ApplicationRecord> {
    const res = await apiClient.post(`/applications/${id}/ceremony-status`, {
      action,
      reason
    });
    return res.data.data.application as ApplicationRecord;
  },

  async reschedule(id: string, slotDate: string, slotStartTime: string, reason?: string) {
    const res = await apiClient.post(`/applications/${id}/reschedule`, {
      slotDate,
      slotStartTime,
      reason
    });
    return res.data.data.application as ApplicationRecord;
  }
};
