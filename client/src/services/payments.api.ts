import { PaymentRecord } from '../types/nikah.types';
import { apiClient } from './apiClient';

export const paymentsApi = {
  async listQueue(): Promise<PaymentRecord[]> {
    const res = await apiClient.get('/payments');
    return res.data.data.payments as PaymentRecord[];
  },

  async submitProof(
    applicationId: string,
    method: 'EasyPaisa' | 'SadaPay' | 'BankTransfer' | 'Cash',
    transactionRef: string,
    file: File
  ) {
    const form = new FormData();
    form.append('method', method);
    form.append('transactionRef', transactionRef);
    form.append('proof', file);
    const res = await apiClient.post(`/payments/${applicationId}/proof`, form);
    return res.data.data;
  },

  async verify(paymentId: string) {
    const res = await apiClient.post(`/payments/${paymentId}/verify`);
    return res.data.data;
  },

  async reject(paymentId: string, reason: string) {
    const res = await apiClient.post(`/payments/${paymentId}/reject`, { reason });
    return res.data.data;
  },

  async recordCash(applicationId: string, receiptNote?: string) {
    const res = await apiClient.post(`/payments/${applicationId}/cash`, { receiptNote });
    return res.data.data;
  },

  async getReceiptMeta(applicationId: string) {
    const res = await apiClient.get(`/receipts/${applicationId}/meta`);
    return res.data.data.receipt as {
      _id: string;
      receiptNumber: string;
      qrToken: string;
      issuedAt: string;
    } | null;
  },

  async downloadReceiptPdf(applicationId: string): Promise<Blob> {
    const res = await apiClient.get(`/receipts/${applicationId}/pdf`, {
      responseType: 'blob'
    });
    return res.data as Blob;
  },

  async verifyQrToken(qrToken: string) {
    const res = await apiClient.get(`/receipts/verify/${encodeURIComponent(qrToken)}`);
    return res.data.data as {
      valid: boolean;
      receiptNumber: string;
      applicationCode: string;
      applicantName: string;
      slotDate: string;
      slotStartTime: string;
      slotEndTime: string;
      guestCount: number;
      status: string;
    };
  }
};
