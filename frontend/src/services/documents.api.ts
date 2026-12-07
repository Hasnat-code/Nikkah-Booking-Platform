import { DocumentChecklistItem, DocumentPersonRole } from '../types/nikah.types';
import { apiClient } from './apiClient';

export const documentsApi = {
  async list(applicationId: string): Promise<DocumentChecklistItem[]> {
    const res = await apiClient.get(`/documents/${applicationId}`);
    return res.data.data.documents as DocumentChecklistItem[];
  },

  async upload(
    applicationId: string,
    personRole: DocumentPersonRole,
    frontFile: File,
    backFile?: File
  ): Promise<DocumentChecklistItem> {
    const form = new FormData();
    form.append('front', frontFile);
    if (backFile) form.append('back', backFile);
    const res = await apiClient.post(`/documents/${applicationId}/${personRole}`, form);
    return res.data.data.document as DocumentChecklistItem;
  },

  async review(documentId: string, decision: 'Verified' | 'Rejected', reason?: string) {
    const res = await apiClient.post(`/documents/${documentId}/review`, { decision, reason });
    return res.data.data;
  },

  async getSignedUrl(documentId: string, side: 'front' | 'back' = 'front') {
    const res = await apiClient.get(`/documents/${documentId}/signed-url`, {
      params: { side }
    });
    return res.data.data as { url: string; expiresAt: string };
  },

  async uploadCertificate(applicationId: string, file: File) {
    const form = new FormData();
    form.append('certificate', file);
    const res = await apiClient.post(`/certificates/${applicationId}/upload`, form);
    return res.data.data;
  },

  async downloadCertificate(applicationId: string): Promise<Blob> {
    const res = await apiClient.get(`/certificates/${applicationId}/download`, {
      responseType: 'blob'
    });
    return res.data as Blob;
  }
};
