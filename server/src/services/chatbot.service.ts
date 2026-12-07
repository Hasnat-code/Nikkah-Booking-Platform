import { ChatEscalationModel } from '../models/ChatEscalation.model';
import { FaqModel } from '../models/Faq.model';
import { generateGroundedLlmReply } from '../integrations/ai/llm.client';
import { chatwootClient } from '../integrations/chatwoot/chatwoot.client';
import { n8nClient } from '../integrations/n8n/n8n.client';
import { vchatClient } from '../integrations/vchat/vchat.client';
import { AppError } from '../utils/AppError';

const RESTRICTED_ACTION_PATTERNS = [
  'approve my application',
  'approve application',
  'verify my payment',
  'verify payment',
  'verify my cnic',
  'authenticate cnic',
  'legal eligibility',
  'legally eligible'
];

const KEYWORD_SYNONYMS: Array<{ terms: string[]; categoryHints: string[] }> = [
  { terms: ['fee', 'kitni', '1000', 'rs', 'payment', 'easypaisa', 'sadapay', 'bank', 'fees', 'فیس'], categoryHints: ['fees', 'payment'] },
  { terms: ['cnic', '8', 'eight', 'document', 'documents', 'witness', 'wali', 'شناختی'], categoryHints: ['documents', 'cnic'] },
  { terms: ['15', 'advance', 'days', 'slot', 'duration', '30', 'timing', 'hours', 'دن'], categoryHints: ['booking', 'slots'] },
  { terms: ['photo', 'photography', 'video', 'camera', 'pictures', 'تصویر'], categoryHints: ['etiquette', 'photography'] },
  { terms: ['food', 'drink', 'flower', 'petals', 'sweets', 'khana', 'کھانا'], categoryHints: ['etiquette', 'hall'] },
  { terms: ['certificate', 'nikahnama', 'nikah nama', 'registration', 'سند'], categoryHints: ['certificate', 'registration'] },
  { terms: ['dress', 'modest', 'purdah', 'ladies', 'separate', 'لباس'], categoryHints: ['etiquette', 'dress'] },
  { terms: ['qr', 'gate', 'security', 'bahria', 'receipt', 'pass'], categoryHints: ['security', 'receipt'] }
];

function scoreFaqMatch(question: string, faq: { category: string; questionEn: string; answerEn: string; questionUr: string; answerUr: string }): number {
  const q = question.toLowerCase();
  const hay = `${faq.category} ${faq.questionEn} ${faq.answerEn} ${faq.questionUr} ${faq.answerUr}`.toLowerCase();
  let score = 0;

  const words = q.split(/\W+/).filter((w) => w.length >= 3);
  for (const word of words) {
    if (hay.includes(word)) score += 2;
  }

  for (const group of KEYWORD_SYNONYMS) {
    const qMatches = group.terms.some((t) => q.includes(t));
    const faqMatches =
      group.categoryHints.some((c) => hay.includes(c)) ||
      group.terms.some((t) => hay.includes(t));
    if (qMatches && faqMatches) {
      score += 5;
    }
  }

  return score;
}

export const chatbotService = {
  async listFaqs(includeUnpublished = false) {
    const filter = includeUnpublished ? {} : { isPublished: true };
    return FaqModel.find(filter).sort({ category: 1, createdAt: 1 });
  },

  async createFaq(input: {
    category: string;
    questionEn: string;
    answerEn: string;
    questionUr?: string;
    answerUr?: string;
    sourceReference: string;
    version?: string;
    isPublished?: boolean;
  }) {
    return FaqModel.create(input);
  },

  async escalate(input: {
    question: string;
    conversationSummary?: string;
    applicationCode?: string;
    userName?: string;
    userContact?: string;
  }) {
    const cwRes = await chatwootClient.createEscalationConversation({
      contact: {
        name: input.userName || 'Mosque Visitor',
        phone: input.userContact && input.userContact.includes('@') ? undefined : input.userContact,
        email: input.userContact && input.userContact.includes('@') ? input.userContact : undefined
      },
      applicationCode: input.applicationCode,
      userQuestion: input.question,
      conversationSummary:
        input.conversationSummary || 'Visitor question escalated from Mosque Desk Assistant.'
    });

    const vchatRes = await vchatClient.sendSessionMessage({
      to: input.userContact || 'support-desk',
      message: `Support escalation logged for "${input.question}".`
    });

    await n8nClient.triggerEvent('escalation.created', {
      applicationCode: input.applicationCode || '',
      question: input.question,
      chatwootConversationId: cwRes.conversationId
    });

    const escalation = await ChatEscalationModel.create({
      applicationCode: input.applicationCode || '',
      userName: input.userName || 'Mosque Visitor',
      userContact: input.userContact || '',
      userQuestion: input.question,
      conversationSummary:
        input.conversationSummary || 'Escalated because policy lookup had low confidence.',
      chatwootConversationId: cwRes.conversationId,
      vchatTicketId: vchatRes.messageId,
      status: 'Open'
    });

    return escalation;
  },

  async ask(input: {
    question: string;
    applicationCode?: string;
    userName?: string;
    userContact?: string;
  }) {
    const qLower = input.question.toLowerCase();

    if (RESTRICTED_ACTION_PATTERNS.some((p) => qLower.includes(p))) {
      return {
        grounded: true,
        refused: true,
        escalated: false,
        answer:
          'This assistant shares published mosque instructions only. Authorized Booking, Finance, and Document Admins review applications, verify payments, judge eligibility, and inspect CNICs.',
        sourceReference: 'Mosque Desk Safety Guardrail'
      };
    }

    const faqs = await FaqModel.find({ isPublished: true });
    const scored = faqs
      .map((faq) => ({ faq, score: scoreFaqMatch(input.question, faq) }))
      .sort((a, b) => b.score - a.score);

    const best = scored[0];
    if (best && best.score >= 5) {
      const llmReply = await generateGroundedLlmReply(
        input.question,
        scored.slice(0, 4).map((s) => s.faq)
      );
      if (llmReply && llmReply.answered) {
        return {
          grounded: true,
          refused: false,
          escalated: false,
          answer: llmReply.answer,
          sourceReference: best.faq.sourceReference
        };
      }

      const prefersUrdu = /[\u0600-\u06FF]/.test(input.question);
      const answer =
        prefersUrdu && best.faq.answerUr ? best.faq.answerUr : best.faq.answerEn;

      return {
        grounded: true,
        refused: false,
        escalated: false,
        answer,
        sourceReference: best.faq.sourceReference
      };
    }

    // Refuse to invent rules and escalate cleanly to Chatwoot, vChat, and n8n.
    const escalation = await this.escalate({
      question: input.question,
      conversationSummary: 'No published FAQ matched this visitor question.',
      applicationCode: input.applicationCode,
      userName: input.userName,
      userContact: input.userContact
    });

    return {
      grounded: false,
      refused: true,
      escalated: true,
      escalationId: escalation._id.toString(),
      answer:
        'I do not have an official mosque policy answer for this question. I forwarded your question to the Mosque Support Desk so staff can respond directly.',
      sourceReference: 'Support Escalation'
    };
  },

  async listEscalations() {
    return ChatEscalationModel.find().sort({ createdAt: -1 });
  },

  async resolveEscalation(id: string, notes?: string) {
    const esc = await ChatEscalationModel.findByIdAndUpdate(
      id,
      { $set: { status: 'Resolved', resolutionNotes: notes || 'Resolved by Support Admin.' } },
      { new: true }
    );
    if (!esc) {
      throw new AppError(404, 'Escalation record not found.', 'NOT_FOUND');
    }
    return esc;
  }
};
