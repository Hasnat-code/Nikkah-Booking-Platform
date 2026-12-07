import React, { useEffect, useState } from 'react';
import { PageShell } from '../components/layout/PageShell';
import { useTransitionWipe } from '../context/TransitionContext';
import { chatApi } from '../services/chat.api';
import { FaqEntry } from '../types/nikah.types';

const OFFICIAL_RULES = [
  { en: 'Respect the sanctity, quiet atmosphere, and etiquette of Grand Jame Masjid.', ur: 'گرینڈ جامع مسجد کے تقدس، خاموشی اور آداب کا مکمل خیال رکھیں۔' },
  { en: 'Parents of the bride and groom submit the application and bring original identity cards with copies.', ur: 'دلہا اور دلہن کے والدین درخواست جمع کروائیں اور اصل شناختی کارڈ بمعہ نقول ساتھ لائیں۔' },
  { en: 'Mosque staff conduct a Nikah only with mutual and family consent.', ur: 'مسجد میں نکاح صرف فریقین اور خاندانوں کی باہمی رضامندی سے پڑھایا جاتا ہے۔' },
  { en: 'Families provide eight identity card copies before the Nikah, four from each side.', ur: 'نکاح سے قبل آٹھ شناختی کارڈ کی نقول جمع کروانا لازمی ہیں، چار ہر فریق کی طرف سے۔' },
  { en: 'Attendees wear modest clothing. Women cover their head and body according to mosque instructions.', ur: 'شرکاء باوقار لباس پہنیں۔ خواتین مسجد کی ہدایات کے مطابق سر اور جسم ڈھانپیں۔' },
  { en: 'If a prayer time begins during the visit, attendees perform wudu and join the congregation.', ur: 'اگر حاضری کے دوران نماز کا وقت ہو جائے تو شرکاء وضو کر کے باجماعت نماز ادا کریں۔' },
  { en: 'Separate seating serves men and women. Men stay away from the ladies section after the Nikah.', ur: 'خواتین اور حضرات کے لیے الگ انتظامات ہیں۔ نکاح کے بعد مرد خواتین کے حصے کی طرف نہ جائیں۔' },
  { en: 'Only the authorized Khateeb, Imam, or designated registrar conducts the Nikah.', ur: 'صرف مجاز خطیب، امام یا نامزد نمائندہ ہی نکاح پڑھانے کا مجاز ہے۔' },
  { en: 'The bride and groom disclose their exact marital status on the application form.', ur: 'دلہا اور دلہن درخواست فارم میں اپنی درست ازدواجی حیثیت ظاہر کریں۔' },
  { en: 'Notify the mosque of your guest count in advance and keep attendance limited.', ur: 'مہمانوں کی تعداد کی پیشگی اطلاع دیں اور حاضری محدود رکھیں۔' },
  { en: 'Joint photography and videography of the bride and groom are prohibited. Staff permit limited photographs during Nikah signing only.', ur: 'دلہا اور دلہن کی مشترکہ فوٹوگرافی اور ویڈیوگرافی منع ہے۔ دستخط کے وقت محدود تصاویر کی اجازت ہے۔' },
  { en: 'No food, drinks, flowers, or items that soil the mosque hall are permitted.', ur: 'مسجد ہال میں کھانے پینے کی اشیاء، پھول یا گندگی پھیلانے والی چیزیں لانا منع ہے۔' },
  { en: 'Supervise children, follow bag restrictions, and contact the Khateeb several days before the Nikah regarding Nikah Nama papers.', ur: 'بچوں کا خیال رکھیں، بیگ کی پابندیوں پر عمل کریں اور نکاح نامہ کے لیے چند روز قبل خطیب سے رابطہ کریں۔' }
];

const FALLBACK_FAQS: FaqEntry[] = [
  {
    category: 'Booking',
    questionEn: 'How many days ahead must we book a Nikah slot?',
    answerEn: 'Book at least 15 days before your ceremony date. Each slot lasts 30 minutes.',
    questionUr: 'نکاح کا وقت کتنے دن پہلے بک کروانا ضروری ہے؟',
    answerUr: 'تقریب سے کم از کم 15 دن پہلے بکنگ کروائیں۔',
    sourceReference: 'Mosque Booking Policy'
  },
  {
    category: 'Fees',
    questionEn: 'What is the official booking fee and how do we pay?',
    answerEn:
      'The official fee is Rs. 1,000. After Booking Admin approves your application, pay via EasyPaisa, SadaPay, bank transfer, or cash at the mosque office, then upload your proof.',
    questionUr: 'نکاح بکنگ فیس کتنی ہے اور کیسے ادا کی جائے؟',
    answerUr: 'سرکاری فیس 1,000 روپے ہے۔',
    sourceReference: 'Mosque Fee Policy'
  },
  {
    category: 'Documents',
    questionEn: 'Which eight CNIC copies are required?',
    answerEn:
      'Upload four from the groom side (Groom, Father, Witness 1, Witness 2) and four from the bride side (Bride, Father or Wali, Witness 1, Witness 2). Bring original CNICs on ceremony day.',
    questionUr: 'کون سے آٹھ شناختی کارڈ درکار ہیں؟',
    answerUr: 'چار دلہا اور چار دلہن کی طرف سے شناختی کارڈ کی نقول لازمی ہیں۔',
    sourceReference: 'Mosque Rule #4'
  }
];

export const RulesPage: React.FC = () => {
  const { navigateWithWipe } = useTransitionWipe();
  const [lang, setLang] = useState<'en' | 'ur'>('en');
  const [faqs, setFaqs] = useState<FaqEntry[]>(FALLBACK_FAQS);
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  useEffect(() => {
    chatApi
      .listFaqs()
      .then((items) => {
        if (items.length > 0) setFaqs(items);
      })
      .catch(() => {
        // Keep local fallback FAQs if API is offline.
      });
  }, []);

  return (
    <PageShell>
      <section className="portal-section">
        <div className="portal-container">
          <div className="portal-header">
            <div>
              <p className="eyebrow-s" style={{ color: 'var(--tomato)', marginBottom: '0.4rem' }}>
                Grand Jame Masjid Bahria Town Lahore
              </p>
              <h1 className="portal-heading">
                MOSQUE <span className="alt-word">RULES</span>
              </h1>
            </div>
            <button type="button" className="k-btn" onClick={() => navigateWithWipe('/book')}>
              Proceed to Book Nikah
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="k-card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  marginBottom: '1.25rem'
                }}
              >
                <div>
                  <h2
                    style={{
                      fontVariationSettings: '"wght" 700, "wdth" 72',
                      fontSize: '1.8rem',
                      textTransform: 'uppercase'
                    }}
                  >
                    Official Mosque Nikah Instructions (13 Rules)
                  </h2>
                  <p className="editorial-p" style={{ fontSize: '1rem' }}>
                    Published from the Grand Jame Masjid Nikah Instructions and Application Form.
                  </p>
                </div>
                <button
                  type="button"
                  className="k-btn k-btn-ink"
                  onClick={() => setLang((prev) => (prev === 'en' ? 'ur' : 'en'))}
                >
                  {lang === 'en' ? 'Switch to Urdu (اردو)' : 'Switch to English'}
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {OFFICIAL_RULES.map((rule, i) => (
                  <div
                    key={i}
                    className="k-card-cream"
                    style={{ display: 'flex', gap: '0.85rem', alignItems: 'flex-start' }}
                  >
                    <span className="k-pill k-pill-tomato">{i + 1}</span>
                    <div style={{ flex: 1 }} className={lang === 'ur' ? 'urdu-text' : ''}>
                      {lang === 'ur' ? rule.ur : rule.en}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="k-grid-2">
              <div>
                <h2
                  style={{
                    fontVariationSettings: '"wght" 700, "wdth" 72',
                    fontSize: '1.6rem',
                    textTransform: 'uppercase',
                    marginBottom: '1rem'
                  }}
                >
                  Frequently Asked Questions
                </h2>
                {faqs.map((f, idx) => {
                  const isOpen = openIdx === idx;
                  return (
                    <div key={f.questionEn} className={`faq-item ${isOpen ? 'open' : ''}`}>
                      <button
                        type="button"
                        className="faq-q"
                        onClick={() => setOpenIdx(isOpen ? null : idx)}
                      >
                        <span className={lang === 'ur' && f.questionUr ? 'urdu-text' : ''}>
                          {lang === 'ur' && f.questionUr ? f.questionUr : f.questionEn}
                        </span>
                        <span>{isOpen ? '−' : '+'}</span>
                      </button>
                      <div
                        className={`faq-a editorial-p ${lang === 'ur' && f.answerUr ? 'urdu-text' : ''}`}
                        style={{ fontSize: '1rem' }}
                      >
                        {lang === 'ur' && f.answerUr ? f.answerUr : f.answerEn}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="k-card" style={{ background: 'var(--ink)', color: 'var(--cream)', height: 'fit-content' }}>
                <span className="k-pill k-pill-tomato" style={{ marginBottom: '0.85rem' }}>
                  Mosque Office
                </span>
                <h3
                  style={{
                    fontVariationSettings: '"wght" 700, "wdth" 72',
                    fontSize: '1.8rem',
                    textTransform: 'uppercase'
                  }}
                >
                  Khateeb &amp; Registration Desk
                </h3>
                <p className="editorial-p" style={{ fontSize: '1.05rem', margin: '0.75rem 0 1.25rem', opacity: 0.9 }}>
                  Visit the administration office several days before your ceremony to confirm Nikah
                  Nama details and present original CNICs.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.92rem' }}>
                  <div>
                    <strong>Location:</strong> Sector E, Grand Jamia Masjid, Bahria Town, Lahore
                  </div>
                  <div>
                    <strong>Office Timings:</strong> Monday to Sunday, 9:00 AM to 5:00 PM
                  </div>
                  <div>
                    <strong>Phone &amp; WhatsApp:</strong> +92 (42) 3534-1800
                  </div>
                  <div>
                    <strong>Email:</strong> nikah.registry@grandjamiamasjid.pk
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
};
