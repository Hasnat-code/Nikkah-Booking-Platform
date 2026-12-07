import { FaqEntry } from '../types/nikah.types';
import { apiClient } from './apiClient';

export const chatApi = {
  async listFaqs(): Promise<FaqEntry[]> {
    const res = await apiClient.get('/faqs');
    return res.data.data.faqs as FaqEntry[];
  },

  async ask(input: {
    question: string;
    applicationCode?: string;
    userName?: string;
    userContact?: string;
  }) {
    const res = await apiClient.post('/chatbot/ask', input);
    return res.data.data as {
      grounded: boolean;
      refused: boolean;
      escalated: boolean;
      escalationId?: string;
      answer: string;
      sourceReference: string;
    };
  },

  async escalate(input: {
    question: string;
    conversationSummary?: string;
    applicationCode?: string;
    userName?: string;
    userContact?: string;
  }) {
    const res = await apiClient.post('/chatbot/escalate', input);
    return res.data.data.escalation;
  }
};
