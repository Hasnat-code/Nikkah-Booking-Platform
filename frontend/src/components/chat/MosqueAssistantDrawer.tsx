import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { chatApi } from '../../services/chat.api';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  escalateQuestion?: string;
  escalatedId?: string;
}

interface MosqueAssistantDrawerProps {
  open: boolean;
  onToggle: (open: boolean) => void;
}

function offlineFallbackAnswer(raw: string): { text: string; escalate?: string } {
  const q = raw.toLowerCase();
  if (q.includes('approve') || q.includes('verify my')) {
    return {
      text: 'Mosque administrators review applications and verify payments. This assistant provides official mosque instructions only.'
    };
  }
  if (q.includes('fee') || q.includes('kitni') || q.includes('1000') || q.includes('pay')) {
    return {
      text: 'The official Nikah booking fee is Rs. 1,000. After Booking Admin approves your application, pay via EasyPaisa, SadaPay, bank transfer, or cash at the mosque office, then upload your proof.'
    };
  }
  if (q.includes('cnic') || q.includes('document') || q.includes('8')) {
    return {
      text: 'Upload eight CNIC copies: four from the groom side (Groom, Father, 2 Witnesses) and four from the bride side (Bride, Father or Wali, 2 Witnesses). Bring original CNICs on ceremony day.'
    };
  }
  if (q.includes('photo') || q.includes('video') || q.includes('camera')) {
    return {
      text: 'Joint photography and videography of the bride and groom are prohibited. Mosque staff permit limited photos during Nikah signing only.'
    };
  }
  return {
    text: 'I do not have an official policy answer for that question. Send it directly to the Mosque Support Desk so staff can respond.',
    escalate: raw
  };
}

export const MosqueAssistantDrawer: React.FC<MosqueAssistantDrawerProps> = ({
  open,
  onToggle
}) => {
  const { user, showToast } = useAuth();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'Assalam-o-Alaikum. Ask about Grand Jame Masjid Nikah fees, 15-day advance booking, 8 CNICs, photography rules, or timings in English, Urdu, or Roman Urdu.'
    }
  ]);

  const sendQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || busy) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setBusy(true);

    try {
      const reply = await chatApi.ask({
        question: trimmed,
        userName: user?.fullName,
        userContact: user?.email || user?.phone
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: reply.answer,
          escalatedId: reply.escalationId
        }
      ]);
      if (reply.escalated) {
        showToast('Question forwarded to Mosque Support Desk (Chatwoot & n8n).');
      }
    } catch {
      const fb = offlineFallbackAnswer(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: fb.text,
          escalateQuestion: fb.escalate
        }
      ]);
    } finally {
      setBusy(false);
    }
  };

  const handleManualEscalate = async (msgId: string, question: string) => {
    try {
      const esc = await chatApi.escalate({
        question,
        userName: user?.fullName || 'Mosque Visitor',
        userContact: user?.email || user?.phone || ''
      });
      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, escalatedId: esc._id, escalateQuestion: undefined } : m))
      );
      showToast('Escalation sent to Mosque Support Desk.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send escalation right now.');
    }
  };

  return (
    <>
      <button
        type="button"
        className="chat-fab"
        id="chatFab"
        aria-label="Open Mosque Desk Assistant"
        onClick={() => onToggle(!open)}
      >
        <span>Mosque Desk</span>
      </button>

      <div className={`chat-drawer ${open ? 'open' : ''}`} id="chatDrawer" aria-label="Mosque Assistant Chat">
        <div
          style={{
            background: 'var(--ink)',
            color: 'var(--cream)',
            padding: '0.85rem 1rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div>
            <div
              style={{
                fontVariationSettings: '"wght" 700, "wdth" 72',
                textTransform: 'uppercase',
                fontSize: '0.95rem'
              }}
            >
              Mosque Desk Assistant
            </div>
            <div style={{ fontSize: '0.74rem', opacity: 0.78 }}>
              Grounded in official mosque instructions
            </div>
          </div>
          <button
            type="button"
            onClick={() => onToggle(false)}
            style={{ color: 'var(--cream)', fontSize: '1.25rem', padding: '0.2rem 0.5rem' }}
            aria-label="Close Mosque Assistant"
          >
            &times;
          </button>
        </div>

        <div className="chat-messages">
          {messages.map((m) => (
            <React.Fragment key={m.id}>
              <div className={`chat-bubble ${m.sender}`}>{m.text}</div>
              {m.escalateQuestion && (
                <button
                  type="button"
                  className="k-btn k-btn-ink k-btn-sm"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() => void handleManualEscalate(m.id, m.escalateQuestion!)}
                >
                  Escalate to Support Desk
                </button>
              )}
              {m.escalatedId && (
                <div style={{ fontSize: '0.72rem', opacity: 0.75 }}>
                  Logged in Support Queue ({m.escalatedId})
                </div>
              )}
            </React.Fragment>
          ))}
        </div>

        <div
          style={{
            padding: '0.5rem 0.75rem',
            borderTop: '1.5px solid rgba(20,17,16,0.15)',
            display: 'flex',
            gap: '0.35rem',
            flexWrap: 'wrap',
            background: 'var(--white)'
          }}
        >
          {['Fees kitni hai?', '8 CNICs list', 'Photography rules'].map((chip) => (
            <button
              key={chip}
              type="button"
              className="k-pill"
              onClick={() => void sendQuestion(chip)}
            >
              {chip}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuestion(input);
          }}
          style={{ display: 'flex', borderTop: '2px solid var(--ink)' }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask in English or Roman Urdu..."
            style={{
              flex: 1,
              padding: '0.65rem 0.8rem',
              border: 'none',
              background: 'var(--white)',
              fontSize: '0.88rem',
              outline: 'none'
            }}
          />
          <button
            type="submit"
            disabled={busy}
            style={{
              background: 'var(--tomato)',
              color: 'var(--white)',
              padding: '0 1rem',
              fontVariationSettings: '"wght" 700, "wdth" 72',
              textTransform: 'uppercase',
              fontSize: '0.85rem'
            }}
          >
            Send
          </button>
        </form>
      </div>
    </>
  );
};
