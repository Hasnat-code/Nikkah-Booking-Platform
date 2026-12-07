import { getIntegrationsConfig } from '../../config/integrations';

export interface GroundedFaqSnippet {
  category: string;
  questionEn: string;
  answerEn: string;
  questionUr: string;
  answerUr: string;
  sourceReference: string;
}

export interface LlmReply {
  answered: boolean;
  answer: string;
  mocked: boolean;
}

export async function generateGroundedLlmReply(
  question: string,
  faqs: GroundedFaqSnippet[]
): Promise<LlmReply | null> {
  const cfg = getIntegrationsConfig();
  if (!cfg.llm.configured || cfg.mockMode) {
    return null;
  }

  const contextText = faqs
    .map(
      (f, i) =>
        `[${i + 1}] (${f.sourceReference}) Q: ${f.questionEn} | A: ${f.answerEn}` +
        (f.answerUr ? ` | UR: ${f.answerUr}` : '')
    )
    .join('\n');

  const systemPrompt = [
    'You are the Mosque Desk Assistant for Grand Jame Masjid Bahria Town Lahore.',
    'Answer ONLY using the verified mosque policy excerpts below.',
    'Support English, Urdu, and Roman Urdu.',
    'Never approve applications, verify payments, judge legal eligibility, or authenticate CNICs.',
    'If the excerpts do not directly answer the question, reply with exact token: ESCALATE_TO_STAFF.',
    '',
    contextText
  ].join('\n');

  const response = await fetch(`${cfg.llm.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.llm.apiKey}`
    },
    body: JSON.stringify({
      model: cfg.llm.model,
      temperature: 0.1,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: question }
      ]
    })
  });

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content || content.includes('ESCALATE_TO_STAFF')) {
    return { answered: false, answer: '', mocked: false };
  }

  return {
    answered: true,
    answer: content,
    mocked: false
  };
}
