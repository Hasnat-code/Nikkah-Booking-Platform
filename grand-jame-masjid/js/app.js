    (function () {
      'use strict';

      /* ====================================================================
         A. FAILSAFE & IMAGE FALLBACK HANDLER
      ==================================================================== */
      function forceRevealAll() {
        document.documentElement.setAttribute('data-page-ready', 'true');
        document.documentElement.setAttribute('data-revealed', 'true');
        const wipe = document.getElementById('loadWipe');
        if (wipe) wipe.setAttribute('data-transition-ready', 'true');
        document.querySelectorAll('[data-text-reveal],[data-scroll-reveal]').forEach(el => {
          el.style.visibility = 'visible';
          el.style.opacity = '1';
        });
      }

      const failsafeTimer = setTimeout(() => {
        if (!document.documentElement.hasAttribute('data-page-ready')) {
          forceRevealAll();
        }
      }, 4000);

      // Attach clean architectural fallback to every real mosque photo
      function attachPhotoFallbacks(root = document) {
        root.querySelectorAll('img[data-slot-name]').forEach(img => {
          if (img.dataset.fbBound) return;
          img.dataset.fbBound = '1';
          img.addEventListener('error', function () {
            const slot = this.getAttribute('data-slot-name') || 'Mosque Photo';
            const parent = this.parentElement;
            if (!parent) return;
            const fb = document.createElement('div');
            fb.className = 'photo-fallback';
            fb.innerHTML = `
              <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round">
                <path d="M20 82V48C20 26 50 14 50 14C50 14 80 26 80 48V82H20Z"/>
                <line x1="50" y1="14" x2="50" y2="82"/>
              </svg>
              <span>ADD PHOTO: ${slot}</span>
            `;
            this.replaceWith(fb);
          });
        });
      }
      attachPhotoFallbacks();

      /* ====================================================================
         B. DATA & STATE (LOCALSTORAGE PERSISTENCE)
      ==================================================================== */
      const STORAGE_KEY = 'gjm_nikah_kolibrie_v1';
      const SYSTEM_TODAY = '2026-12-02';
      const MIN_ADVANCE_DATE = '2026-12-17';

      const TIME_SLOTS = [
        '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM',
        '11:00 AM', '11:30 AM', '02:00 PM', '02:30 PM',
        '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM',
        '06:00 PM', '06:30 PM', '07:00 PM', '07:30 PM'
      ];

      const DOC_SLOTS = [
        { key: 'groom', side: 'Groom Side', label: 'Groom CNIC' },
        { key: 'groomFather', side: 'Groom Side', label: "Groom's Father CNIC" },
        { key: 'groomW1', side: 'Groom Side', label: 'Groom Witness 1 CNIC' },
        { key: 'groomW2', side: 'Groom Side', label: 'Groom Witness 2 CNIC' },
        { key: 'bride', side: 'Bride Side', label: 'Bride CNIC' },
        { key: 'brideWali', side: 'Bride Side', label: "Bride's Father / Wali CNIC" },
        { key: 'brideW1', side: 'Bride Side', label: 'Bride Witness 1 CNIC' },
        { key: 'brideW2', side: 'Bride Side', label: 'Bride Witness 2 CNIC' }
      ];

      const STAGE_MODALS = [
        {
          title: 'MAIN NIKAH HALL',
          badge: 'Step 01 • Venue & Arrangements',
          body: 'Grand Jame Masjid hosts the groom, male family members, witnesses, and the authorized Khateeb inside the main prayer hall. The bride and female guests assemble in the dedicated first-floor ladies section with full privacy.',
          bullets: [
            'Only the authorized Khateeb or designated Imam conducts the Nikah.',
            'No food, drinks, flower petals, or decorative items enter the mosque hall.',
            'Joint photography of the bride and groom is prohibited inside the mosque.'
          ],
          tab: 'rules',
          cta: 'Read All 13 Mosque Rules'
        },
        {
          title: '15-DAY SLOT LOCK',
          badge: 'Step 02 • Advance Scheduling',
          body: 'Applicants reserve a 30-minute ceremony slot at least 15 days before the Nikah date. Submitting an application places the slot on a temporary hold so no other family can double-book the same time.',
          bullets: [
            'Earliest bookable date from 2 Dec 2026 is 17 Dec 2026.',
            'Mosque administrators block Jummah and maintenance slots in real time.',
            'Rejected or cancelled applications release their slot immediately.'
          ],
          tab: 'book',
          cta: 'Open Slot Calendar'
        },
        {
          title: 'RS 1,000 QR PASS',
          badge: 'Step 03 • Payment & Gate Receipt',
          body: 'After Booking Admin approves your application, you pay the Rs. 1,000 mosque fee through EasyPaisa, SadaPay, Meezan Bank transfer, or cash at the office, then upload your transaction proof.',
          bullets: [
            'Finance Admin verifies the payment and issues an official booking reference.',
            'Your printable receipt includes a QR pass containing only your booking token.',
            'Present the pass at the Bahria Town security gate according to security policy.'
          ],
          tab: 'track',
          cta: 'Track & Upload Payment'
        },
        {
          title: 'EIGHT CNIC FILES',
          badge: 'Step 04 • Identity Verification',
          body: 'Families upload eight identity card copies: four from the groom side and four from the bride side. Document Admin verifies each file individually and flags unclear scans for re-upload.',
          bullets: [
            'Groom side: Groom, Father, Witness 1, Witness 2.',
            'Bride side: Bride, Father or Wali, Witness 1, Witness 2.',
            'Parents bring all original CNICs on the ceremony day.'
          ],
          tab: 'track',
          cta: 'Inspect 8-CNIC Checklist'
        },
        {
          title: 'OFFICIAL CERTIFICATE',
          badge: 'Step 05 • Ceremony & Registration',
          body: 'After the Khateeb conducts the Nikah, mosque staff process the registration record and upload the verified certificate to your tracking portal, usually within 3 to 4 working days.',
          bullets: [
            'Contact the Khateeb office several days ahead regarding Nikah Nama papers.',
            'Mosque staff notify you by email and WhatsApp once the certificate is ready.',
            'Download and print your verified record from the Track Application tab.'
          ],
          tab: 'track',
          cta: 'View Demo Certificate'
        }
      ];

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

      const FAQS = [
        { q: 'How many days ahead must we book a Nikah slot?', a: 'Book at least 15 days before your ceremony date. The booking calendar disables earlier dates automatically.' },
        { q: 'What is the official booking fee and how do we pay?', a: 'The mosque booking fee is Rs. 1,000. After Booking Admin approves your application, pay via EasyPaisa, SadaPay, Meezan Bank transfer, or cash at the mosque office, then upload your receipt.' },
        { q: 'Which eight identity card copies are required?', a: 'Upload four CNIC copies from the groom side (Groom, Father, Witness 1, Witness 2) and four from the bride side (Bride, Father or Wali, Witness 1, Witness 2). Bring the originals on ceremony day.' },
        { q: 'Are photography and videography allowed inside the mosque?', a: 'Joint photography and videography of the bride and groom are prohibited. Mosque staff allow limited photos during Nikah document signing only.' },
        { q: 'Can we bring sweets, drinks, or flower petals?', a: 'No. Food, drinks, flowers, and any items that soil the mosque carpets are prohibited.' },
        { q: 'How long is each Nikah slot?', a: 'Each slot lasts 30 minutes. Arrive 15 minutes early for gate pass and original CNIC verification.' },
        { q: 'When is the Nikah registration certificate ready?', a: 'Mosque staff usually upload the verified registration certificate within 3 to 4 working days after the ceremony. This timeframe is an estimate.' },
        { q: 'Does the QR receipt guarantee Bahria Town gate entry?', a: 'Your QR receipt verifies your mosque booking. Gate acceptance follows Bahria Town Lahore security authority policy.' }
      ];

      const ROLES = [
        { id: 'Super Admin', perms: 'Full access: applications, slot blocking, payments, documents, support, audit logs, settings, and CSV export.' },
        { id: 'Booking Admin', perms: 'Reviews applications, approves/rejects/requests changes, manages blocked slots, and records ceremony arrival.' },
        { id: 'Finance Admin', perms: 'Verifies Rs. 1,000 payment proofs, rejects invalid receipts, and records office cash payments.' },
        { id: 'Document Admin', perms: 'Inspects and verifies or rejects each of the eight CNIC copies per application.' },
        { id: 'Support Admin', perms: 'Reviews and resolves visitor escalations sent from the Mosque Desk Assistant.' },
        { id: 'Security / Reception', perms: 'Verifies booking QR references at the gate. CNIC scans and payment proofs remain hidden.' }
      ];

      function makeDocs(mode) {
        return DOC_SLOTS.map((s, idx) => {
          if (mode === 'allVerified') {
            return { ...s, status: 'Verified', fileName: `${s.key}_cnic.pdf`, reason: '' };
          }
          if (mode === 'partial') {
            if (idx < 5) return { ...s, status: 'Verified', fileName: `${s.key}_cnic.jpg`, reason: '' };
            if (idx === 5) return { ...s, status: 'Rejected', fileName: 'bride_wali_blur.jpg', reason: 'Back side blurry, upload clear scan' };
            return { ...s, status: 'Missing', fileName: '', reason: '' };
          }
          return { ...s, status: 'Missing', fileName: '', reason: '' };
        });
      }

      function defaultState() {
        return {
          settings: { enforceAdvanceRule: true },
          blockedSlots: [
            { id: 'b1', date: '2026-12-18', time: '11:30 AM', reason: 'Jummah Prayer Preparation' },
            { id: 'b2', date: '2026-12-20', time: '06:00 PM', reason: 'Mosque Evening Program' }
          ],
          applications: [
            {
              id: 'GJM-2026-1051', bookingRef: '', status: 'PendingApproval',
              date: '2026-12-24', time: '10:30 AM', guestCount: 35,
              applicantName: 'Hamza Tariq', cnic: '35202-4819203-1',
              address: 'House 142-B, Sector C, Jasmine Block, Bahria Town, Lahore',
              residentCategory: 'Bahria Town Resident', mobile: '0300-4182930', email: 'hamza.tariq@example.pk',
              groomName: 'Hamza Tariq', groomMarital: 'Unmarried',
              brideName: 'Ayesha Siddiqa', brideMarital: 'Unmarried',
              recommendedBy: 'Sector C Committee', signature: 'Hamza Tariq', signedAt: '2026-12-01 03:20 PM',
              payment: { status: 'Unpaid', method: '', ref: '', file: '', reason: '' },
              documents: makeDocs('empty'),
              arrived: false, conducted: false, certFile: '',
              history: [{ ts: '2026-12-01 03:20 PM', actor: 'Applicant', status: 'PendingApproval', note: 'Application submitted online. Slot placed on temporary hold.' }]
            },
            {
              id: 'GJM-2026-1048', bookingRef: '', status: 'ApprovedPaymentPending',
              date: '2026-12-22', time: '02:30 PM', guestCount: 40,
              applicantName: 'Bilal Mahmood', cnic: '35201-9283741-5',
              address: 'House 88, Sector E, Talha Block, Bahria Town, Lahore',
              residentCategory: 'Bahria Town Resident', mobile: '0321-8492011', email: 'bilal.mahmood@example.pk',
              groomName: 'Bilal Mahmood', groomMarital: 'Unmarried',
              brideName: 'Fatima Zahra', brideMarital: 'Unmarried',
              recommendedBy: '', signature: 'Bilal Mahmood', signedAt: '2026-11-29 11:05 AM',
              payment: { status: 'Pending', method: '', ref: '', file: '', reason: '' },
              documents: makeDocs('empty'),
              arrived: false, conducted: false, certFile: '',
              history: [
                { ts: '2026-11-29 11:05 AM', actor: 'Applicant', status: 'PendingApproval', note: 'Application submitted online.' },
                { ts: '2026-11-30 10:15 AM', actor: 'Booking Admin', status: 'ApprovedPaymentPending', note: 'Application approved. Rs. 1,000 fee payment instructions sent.' }
              ]
            },
            {
              id: 'GJM-2026-1045', bookingRef: 'REF-88412', status: 'ConfirmedDocumentsPending',
              date: '2026-12-21', time: '04:00 PM', guestCount: 30,
              applicantName: 'Usman Ghani', cnic: '35202-7741290-3',
              address: 'House 19, Street 4, DHA Phase 5, Lahore',
              residentCategory: 'Non-Resident', mobile: '0333-4201988', email: 'usman.ghani@example.pk',
              groomName: 'Usman Ghani', groomMarital: 'Unmarried',
              brideName: 'Zainab Noor', brideMarital: 'Unmarried',
              recommendedBy: 'Maulana Abdul Razzaq', signature: 'Usman Ghani', signedAt: '2026-11-26 01:40 PM',
              payment: { status: 'Verified', method: 'EasyPaisa', ref: 'EP-992847102', file: 'easypaisa_1000.jpg', reason: '' },
              documents: makeDocs('partial'),
              arrived: false, conducted: false, certFile: '',
              history: [
                { ts: '2026-11-26 01:40 PM', actor: 'Applicant', status: 'PendingApproval', note: 'Application submitted online.' },
                { ts: '2026-11-27 09:30 AM', actor: 'Booking Admin', status: 'ApprovedPaymentPending', note: 'Application approved.' },
                { ts: '2026-11-28 02:10 PM', actor: 'Finance Admin', status: 'ConfirmedDocumentsPending', note: 'Rs. 1,000 EasyPaisa payment verified. Receipt REF-88412 issued.' },
                { ts: '2026-11-30 04:00 PM', actor: 'Document Admin', status: 'ConfirmedDocumentsPending', note: "Bride's Father / Wali CNIC rejected: Back side blurry, upload clear scan." }
              ]
            },
            {
              id: 'GJM-2026-1042', bookingRef: 'REF-77309', status: 'ReadyForNikah',
              date: '2026-12-19', time: '11:00 AM', guestCount: 45,
              applicantName: 'Saad Abdullah', cnic: '35202-6152438-7',
              address: 'House 210, Sector B, Umar Block, Bahria Town, Lahore',
              residentCategory: 'Bahria Town Resident', mobile: '0301-7728194', email: 'saad.abdullah@example.pk',
              groomName: 'Saad Abdullah', groomMarital: 'Unmarried',
              brideName: 'Maryam Khalid', brideMarital: 'Unmarried',
              recommendedBy: 'Sector B Committee', signature: 'Saad Abdullah', signedAt: '2026-11-22 10:10 AM',
              payment: { status: 'Verified', method: 'Meezan Bank Transfer', ref: 'MEZN-441029', file: 'meezan_slip.pdf', reason: '' },
              documents: makeDocs('allVerified'),
              arrived: false, conducted: false, certFile: '',
              history: [
                { ts: '2026-11-22 10:10 AM', actor: 'Applicant', status: 'PendingApproval', note: 'Application submitted online.' },
                { ts: '2026-11-24 11:30 AM', actor: 'Finance Admin', status: 'ConfirmedDocumentsPending', note: 'Bank transfer verified. Receipt REF-77309 issued.' },
                { ts: '2026-11-29 03:15 PM', actor: 'Document Admin', status: 'ReadyForNikah', note: 'All 8 CNIC copies verified. Application marked Ready for Nikah.' }
              ]
            },
            {
              id: 'GJM-2026-1035', bookingRef: 'REF-65104', status: 'Completed',
              date: '2026-12-01', time: '03:00 PM', guestCount: 25,
              applicantName: 'Zain Raza', cnic: '35202-3391827-9',
              address: 'House 54, Sector C, Nargis Block, Bahria Town, Lahore',
              residentCategory: 'Bahria Town Resident', mobile: '0345-4192837', email: 'zain.raza@example.pk',
              groomName: 'Zain Raza', groomMarital: 'Unmarried',
              brideName: 'Hira Salman', brideMarital: 'Unmarried',
              recommendedBy: '', signature: 'Zain Raza', signedAt: '2026-11-10 01:00 PM',
              payment: { status: 'Verified', method: 'SadaPay', ref: 'SP-7721904', file: 'sadapay_receipt.jpg', reason: '' },
              documents: makeDocs('allVerified'),
              arrived: true, conducted: true, certFile: 'Nikah_Certificate_GJM-2026-1035.html',
              history: [
                { ts: '2026-11-10 01:00 PM', actor: 'Applicant', status: 'PendingApproval', note: 'Application submitted online.' },
                { ts: '2026-11-12 04:00 PM', actor: 'Finance Admin', status: 'ConfirmedDocumentsPending', note: 'SadaPay fee verified.' },
                { ts: '2026-11-18 11:20 AM', actor: 'Document Admin', status: 'ReadyForNikah', note: 'All 8 CNICs verified.' },
                { ts: '2026-12-01 03:30 PM', actor: 'Booking Admin', status: 'CertificatePending', note: 'Nikah conducted by authorized Khateeb.' },
                { ts: '2026-12-02 09:00 AM', actor: 'Booking Admin', status: 'Completed', note: 'Registration certificate uploaded and delivered.' }
              ]
            }
          ],
          notifications: [
            { ts: '2026-12-02 09:00 AM', appId: 'GJM-2026-1035', channel: 'Email & WhatsApp', to: '0345-4192837', msg: 'Your Nikah registration certificate is ready for download.', status: 'Delivered' },
            { ts: '2026-12-01 03:20 PM', appId: 'GJM-2026-1051', channel: 'Email & WhatsApp', to: '0300-4182930', msg: 'Application GJM-2026-1051 submitted. Pending Booking Admin review.', status: 'Delivered' }
          ],
          escalations: [
            { id: 'ESC-101', ts: '2026-12-01 05:10 PM', question: 'Can we request an exception for a 10-day advance booking due to overseas flight dates?', appId: 'GJM-2026-1051', status: 'Open' }
          ]
        };
      }

      let state = (function loadState() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          return raw ? JSON.parse(raw) : defaultState();
        } catch (e) {
          return defaultState();
        }
      })();

      function saveState() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
        updateBadges();
      }

      // UI state
      let activeTab = 'book';
      let selectedBookDate = MIN_ADVANCE_DATE;
      let selectedBookTime = '10:00 AM';
      let trackedId = 'GJM-2026-1048';
      let rulesLang = 'en';
      let adminRole = 'Super Admin';
      let adminSubTab = 'apps';
      let adminSearch = '';
      let adminBlockDate = '2026-12-18';
      let gateSearchId = 'GJM-2026-1042';

      function nowStr() {
        return '2026-12-02 ' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      }

      function maskCnic(c) {
        if (!c || c.length < 13) return 'XXXXX-XXXXXXX-X';
        return c.slice(0, 5) + '-*******-' + c.slice(-1);
      }

      function formatCnic(v) {
        const d = v.replace(/\D/g, '').slice(0, 13);
        if (d.length <= 5) return d;
        if (d.length <= 12) return d.slice(0, 5) + '-' + d.slice(5);
        return d.slice(0, 5) + '-' + d.slice(5, 12) + '-' + d.slice(12);
      }

      function showToast(msg) {
        const el = document.getElementById('toastBox');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(el._t);
        el._t = setTimeout(() => el.classList.remove('show'), 3600);
      }

      function getSlotStatus(date, time) {
        const blk = state.blockedSlots.find(b => b.date === date && b.time === time);
        if (blk) return { status: 'Blocked', reason: blk.reason };
        const app = state.applications.find(a => a.date === date && a.time === time && !['Rejected', 'Cancelled', 'NoShow'].includes(a.status));
        if (app) {
          if (['PendingApproval', 'ChangesRequested', 'ApprovedPaymentPending', 'PaymentProofSubmitted', 'PaymentRejected'].includes(app.status)) {
            return { status: 'Held', appId: app.id };
          }
          return { status: 'Confirmed', appId: app.id };
        }
        return { status: 'Available' };
      }

      function statusPillClass(st) {
        if (['ReadyForNikah', 'Completed'].includes(st)) return 'k-pill-sage';
        if (['PendingApproval', 'ChangesRequested', 'CertificatePending'].includes(st)) return 'k-pill-butter';
        if (['ApprovedPaymentPending', 'PaymentProofSubmitted'].includes(st)) return 'k-pill-sky';
        if (['Rejected', 'PaymentRejected', 'Cancelled', 'NoShow'].includes(st)) return 'k-pill-tomato';
        return 'k-pill-pink';
      }

      function buildQrSvg(token) {
        const n = 15;
        let seed = 29;
        for (let i = 0; i < token.length; i++) seed += token.charCodeAt(i) * (i + 5);
        let rects = '';
        for (let r = 0; r < n; r++) {
          for (let c = 0; c < n; c++) {
            const finder = (r < 5 && c < 5) || (r < 5 && c >= n - 5) || (r >= n - 5 && c < 5);
            let fill = false;
            if (finder) {
              const lr = r < 5 ? r : r - (n - 5);
              const lc = c < 5 ? c : c - (n - 5);
              fill = lr === 0 || lr === 4 || lc === 0 || lc === 4 || (lr === 2 && lc === 2);
            } else {
              fill = ((seed + r * 31 + c * 17 + r * c * 7) % 5) < 2;
            }
            if (fill) rects += `<rect x="${c}" y="${r}" width="1" height="1" fill="#141110"/>`;
          }
        }
        return `<svg width="128" height="128" viewBox="-1 -1 ${n + 2} ${n + 2}" style="background:#fff;border:2px solid #141110;padding:4px;">${rects}</svg>`;
      }

      function updateBadges() {
        const b1 = document.getElementById('badgeAppsCount');
        const b2 = document.getElementById('badgePendingCount');
        if (b1) b1.textContent = state.applications.length;
        if (b2) b2.textContent = state.applications.filter(a => a.status === 'PendingApproval' || a.status === 'PaymentProofSubmitted').length;
        const openSlots = document.getElementById('footerOpenSlots');
        if (openSlots) {
          const count = TIME_SLOTS.filter(t => getSlotStatus(selectedBookDate, t).status === 'Available').length;
          openSlots.textContent = `${count} 30-min slots open`;
        }
      }

      /* ====================================================================
         C. RENDER PORTAL TABS
      ==================================================================== */
      function switchPortalTab(tab, scrollToPortal = false) {
        activeTab = tab;
        document.querySelectorAll('[data-tab-btn]').forEach(b => b.classList.toggle('active', b.dataset.tabBtn === tab));
        document.querySelectorAll('.mobile-dock button').forEach(b => b.classList.toggle('is-active', b.dataset.portalTab === tab));
        document.querySelectorAll('.portal-panel').forEach(p => p.classList.remove('active'));
        const panel = document.getElementById('panel-' + tab);
        if (panel) panel.classList.add('active');
        renderActivePanel();
        if (scrollToPortal) {
          const target = document.getElementById('portal');
          if (window._lenis) window._lenis.scrollTo(target, { duration: 1.2 });
          else target.scrollIntoView({ behavior: 'smooth' });
        }
        if (window.ScrollTrigger) setTimeout(() => ScrollTrigger.refresh(), 80);
      }

      function renderActivePanel() {
        if (activeTab === 'book') renderBookPanel();
        else if (activeTab === 'track') renderTrackPanel();
        else if (activeTab === 'rules') renderRulesPanel();
        else if (activeTab === 'admin') renderAdminPanel();
      }

      /* --- TAB 1: BOOK NIKAH --- */
      function renderBookPanel() {
        const panel = document.getElementById('panel-book');
        const dateTooSoon = state.settings.enforceAdvanceRule && selectedBookDate < MIN_ADVANCE_DATE;
        const slotsHtml = TIME_SLOTS.map(t => {
          const info = getSlotStatus(selectedBookDate, t);
          const isSel = selectedBookTime === t && info.status === 'Available' && !dateTooSoon;
          const cls = info.status === 'Available' ? (isSel ? 'is-selected' : 'is-available') :
                      info.status === 'Held' ? 'is-held' :
                      info.status === 'Confirmed' ? 'is-confirmed' : 'is-blocked';
          const disabled = info.status !== 'Available' || dateTooSoon ? 'disabled' : '';
          return `
            <button type="button" class="slot-btn ${cls}" data-pick-slot="${t}" ${disabled}>
              <div style="font-variation-settings:'wght' 700, 'wdth' 72; font-size:0.95rem;">${t}</div>
              <div style="font-size:0.72rem; opacity:0.85;">${info.reason || info.status}</div>
            </button>
          `;
        }).join('');

        panel.innerHTML = `
          <form id="nikahBookForm" class="k-card" style="display:flex; flex-direction:column; gap:1.5rem;">
            <div>
              <h3 style="font-variation-settings:'wght' 700, 'wdth' 72; font-size:1.8rem; text-transform:uppercase;">1. Choose Ceremony Date &amp; 30-Minute Slot</h3>
              <p class="editorial-p" style="font-size:1.05rem; margin-top:0.25rem;">Bookings require 15 days advance notice from 2 Dec 2026. Earliest date: 17 Dec 2026.</p>
            </div>

            <div class="k-grid-2">
              <div>
                <label class="k-label" for="bDate">Nikah Date *</label>
                <input type="date" id="bDate" class="k-input" value="${selectedBookDate}" min="${state.settings.enforceAdvanceRule ? MIN_ADVANCE_DATE : SYSTEM_TODAY}" required />
              </div>
              <div>
                <label class="k-label" for="bGuests">Expected Guests (1 to 100) *</label>
                <input type="number" id="bGuests" class="k-input" min="1" max="100" value="30" required />
              </div>
            </div>

            ${dateTooSoon ? `<div class="k-pill k-pill-tomato" style="padding:0.6rem 0.9rem;">Select 17 Dec 2026 or later to satisfy the 15-day advance rule.</div>` : ''}

            <div>
              <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:0.5rem; margin-bottom:0.6rem;">
                <span class="k-label" style="margin:0;">30-Minute Slots for ${selectedBookDate}</span>
                <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
                  <span class="k-pill">Available</span>
                  <span class="k-pill k-pill-butter">Held</span>
                  <span class="k-pill k-pill-sage">Confirmed</span>
                  <span class="k-pill" style="background:#e3dcd0;">Admin Blocked</span>
                </div>
              </div>
              <div class="slot-grid">${slotsHtml}</div>
            </div>

            <hr style="border:none; border-top:2px solid var(--ink);" />

            <div>
              <h3 style="font-variation-settings:'wght' 700, 'wdth' 72; font-size:1.8rem; text-transform:uppercase;">2. Applicant, Couple &amp; Consent Details</h3>
            </div>

            <div class="k-grid-2">
              <div><label class="k-label" for="bAppName">Applicant Full Name *</label><input id="bAppName" class="k-input" required placeholder="Father or guardian name" /></div>
              <div><label class="k-label" for="bCnic">Applicant CNIC *</label><input id="bCnic" class="k-input" required placeholder="35202-1234567-1" maxlength="15" /></div>
              <div style="grid-column: 1 / -1;"><label class="k-label" for="bAddress">Residential Address *</label><input id="bAddress" class="k-input" required placeholder="House, Street, Sector, City" /></div>
              <div>
                <label class="k-label" for="bRes">Residency Category *</label>
                <select id="bRes" class="k-select"><option>Bahria Town Resident</option><option>Non-Resident</option></select>
              </div>
              <div><label class="k-label" for="bMobile">Mobile Number (WhatsApp) *</label><input id="bMobile" class="k-input" required placeholder="0300-1234567" /></div>
              <div><label class="k-label" for="bEmail">Email Address *</label><input type="email" id="bEmail" class="k-input" required placeholder="name@example.pk" /></div>
              <div><label class="k-label" for="bRec">Recommended By (Optional)</label><input id="bRec" class="k-input" placeholder="Mosque committee member" /></div>
              <div><label class="k-label" for="bGroom">Groom Full Name *</label><input id="bGroom" class="k-input" required /></div>
              <div>
                <label class="k-label" for="bGroomStatus">Groom Marital Status *</label>
                <select id="bGroomStatus" class="k-select"><option>Unmarried</option><option>Divorced</option><option>Widowed</option></select>
              </div>
              <div><label class="k-label" for="bBride">Bride Full Name *</label><input id="bBride" class="k-input" required /></div>
              <div>
                <label class="k-label" for="bBrideStatus">Bride Marital Status *</label>
                <select id="bBrideStatus" class="k-select"><option>Unmarried</option><option>Divorced</option><option>Widowed</option></select>
              </div>
              <div style="grid-column: 1 / -1;">
                <label class="k-label" for="bSign">Digital Applicant Signature (Type Full Name) *</label>
                <input id="bSign" class="k-input" required placeholder="Type your full name to sign" style="font-family:'Playfair',serif; font-style:italic; font-size:1.25rem;" />
              </div>
            </div>

            <label style="display:flex; gap:0.75rem; align-items:flex-start; padding:1rem; border:2px solid var(--ink); background:var(--cream); cursor:pointer;">
              <input type="checkbox" id="bConsent" required style="margin-top:0.25rem; width:1.1rem; height:1.1rem; accent-color:var(--tomato);" />
              <span style="font-size:0.9rem; line-height:1.45;">I accept all 13 official Grand Jame Masjid Nikah rules, confirm mutual family consent, agree to pay the Rs. 1,000 booking fee after approval, and will bring original CNICs on ceremony day.</span>
            </label>

            <div id="bookFormErr" style="color:var(--tomato); font-weight:700; display:none;"></div>

            <div>
              <button type="submit" class="k-btn">Submit Nikah Application &amp; Hold Slot</button>
            </div>
          </form>
        `;

        document.getElementById('bDate').addEventListener('change', e => {
          selectedBookDate = e.target.value;
          const cur = getSlotStatus(selectedBookDate, selectedBookTime);
          if (cur.status !== 'Available') {
            const firstOpen = TIME_SLOTS.find(s => getSlotStatus(selectedBookDate, s).status === 'Available');
            selectedBookTime = firstOpen || '';
          }
          updateBadges();
          renderBookPanel();
        });

        panel.querySelectorAll('[data-pick-slot]').forEach(btn => {
          btn.addEventListener('click', () => {
            selectedBookTime = btn.dataset.pickSlot;
            renderBookPanel();
          });
        });

        document.getElementById('bCnic').addEventListener('input', e => {
          e.target.value = formatCnic(e.target.value);
        });

        document.getElementById('nikahBookForm').addEventListener('submit', e => {
          e.preventDefault();
          const err = document.getElementById('bookFormErr');
          const slotCheck = getSlotStatus(selectedBookDate, selectedBookTime);
          if (state.settings.enforceAdvanceRule && selectedBookDate < MIN_ADVANCE_DATE) {
            err.textContent = 'Select a date on or after 17 Dec 2026.';
            err.style.display = 'block';
            return;
          }
          if (!selectedBookTime || slotCheck.status !== 'Available') {
            err.textContent = 'Choose an available 30-minute slot.';
            err.style.display = 'block';
            return;
          }
          const cnic = document.getElementById('bCnic').value.trim();
          if (cnic.length < 15) {
            err.textContent = 'Enter a valid 13-digit CNIC (XXXXX-XXXXXXX-X).';
            err.style.display = 'block';
            return;
          }

          const newId = 'GJM-2026-' + (1052 + state.applications.length);
          const ts = nowStr();
          const newApp = {
            id: newId,
            bookingRef: '',
            status: 'PendingApproval',
            date: selectedBookDate,
            time: selectedBookTime,
            guestCount: Number(document.getElementById('bGuests').value),
            applicantName: document.getElementById('bAppName').value.trim(),
            cnic,
            address: document.getElementById('bAddress').value.trim(),
            residentCategory: document.getElementById('bRes').value,
            mobile: document.getElementById('bMobile').value.trim(),
            email: document.getElementById('bEmail').value.trim(),
            groomName: document.getElementById('bGroom').value.trim(),
            groomMarital: document.getElementById('bGroomStatus').value,
            brideName: document.getElementById('bBride').value.trim(),
            brideMarital: document.getElementById('bBrideStatus').value,
            recommendedBy: document.getElementById('bRec').value.trim(),
            signature: document.getElementById('bSign').value.trim(),
            signedAt: ts,
            payment: { status: 'Unpaid', method: '', ref: '', file: '', reason: '' },
            documents: makeDocs('empty'),
            arrived: false,
            conducted: false,
            certFile: '',
            history: [{ ts, actor: 'Applicant', status: 'PendingApproval', note: 'Application submitted online. Selected 30-minute slot placed on temporary hold.' }]
          };

          state.applications.unshift(newApp);
          state.notifications.unshift({
            ts, appId: newId, channel: 'Email & WhatsApp', to: newApp.mobile,
            msg: `Application ${newId} received. Pending mosque administrator approval.`, status: 'Delivered'
          });
          saveState();
          trackedId = newId;
          showToast(`Application ${newId} submitted. Slot held pending approval.`);
          switchPortalTab('track', false);
        });
      }

      /* --- TAB 2: TRACK APPLICATION --- */
      function renderTrackPanel() {
        const panel = document.getElementById('panel-track');
        const app = state.applications.find(a => a.id.toLowerCase() === trackedId.toLowerCase());

        const demoPills = state.applications.slice(0, 6).map(a => `
          <button type="button" class="k-pill ${a.id === trackedId ? 'k-pill-tomato' : ''}" data-load-app="${a.id}">
            ${a.id} (${a.status})
          </button>
        `).join('');

        let detailHtml = `
          <div class="k-card" style="text-align:center; padding:2.5rem;">
            <h3 style="font-variation-settings:'wght' 700, 'wdth' 72; text-transform:uppercase;">Application Not Found</h3>
            <p class="editorial-p" style="margin-top:0.5rem;">Check your Application ID or click one of the demo records above.</p>
          </div>
        `;

        if (app) {
          const stages = ['Submitted', 'Approved', 'Paid', '8 CNICs', 'Ready', 'Nikah Done', 'Completed'];
          const stageIdx =
            app.status === 'PendingApproval' || app.status === 'ChangesRequested' ? 0 :
            app.status === 'ApprovedPaymentPending' || app.status === 'PaymentProofSubmitted' || app.status === 'PaymentRejected' ? 1 :
            app.status === 'ConfirmedDocumentsPending' ? 2 :
            app.status === 'ReadyForNikah' ? 4 :
            app.status === 'CertificatePending' ? 5 :
            app.status === 'Completed' ? 6 : 0;

          const barHtml = stages.map((s, i) => `
            <div class="stage-step ${i < stageIdx ? 'done' : i === stageIdx ? 'current' : ''}">${s}</div>
          `).join('');

          const paymentSection = (app.status === 'ApprovedPaymentPending' || app.status === 'PaymentRejected') ? `
            <div class="k-card" style="background:var(--butter); margin-top:1.25rem;">
              <h4 style="font-variation-settings:'wght' 700, 'wdth' 72; text-transform:uppercase; font-size:1.3rem;">Submit Rs. 1,000 Booking Fee Proof</h4>
              <p style="font-size:0.9rem; margin:0.4rem 0 1rem;">
                EasyPaisa: <strong>0300-8451200</strong> • SadaPay: <strong>0321-4490811</strong> • Meezan Bank: <strong>PK44 MEZN 0002 1801 0458 2910</strong> • Or Cash at Mosque Office.
              </p>
              ${app.payment.reason ? `<div class="k-pill k-pill-tomato" style="margin-bottom:0.8rem;">Previous proof rejected: ${app.payment.reason}</div>` : ''}
              <form id="payProofForm" class="k-grid-3">
                <div>
                  <label class="k-label">Method</label>
                  <select id="pMethod" class="k-select" style="background:var(--white);">
                    <option>EasyPaisa</option><option>SadaPay</option><option>Meezan Bank Transfer</option><option>Cash at Mosque Office</option>
                  </select>
                </div>
                <div>
                  <label class="k-label">Transaction Ref ID *</label>
                  <input id="pRef" class="k-input" style="background:var(--white);" required placeholder="e.g. EP-8821904" />
                </div>
                <div>
                  <label class="k-label">Receipt Image</label>
                  <input type="file" id="pFile" class="k-input" style="background:var(--white); padding:0.45rem;" accept="image/*,.pdf" />
                </div>
                <div style="grid-column:1 / -1;">
                  <button type="submit" class="k-btn k-btn-ink">Upload Payment Proof</button>
                </div>
              </form>
            </div>
          ` : '';

          const docsSection = app.payment.status === 'Verified' ? `
            <div class="k-card" style="margin-top:1.25rem;">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:1rem;">
                <div>
                  <h4 style="font-variation-settings:'wght' 700, 'wdth' 72; text-transform:uppercase; font-size:1.3rem;">Eight-Person CNIC Checklist</h4>
                  <p style="font-size:0.85rem;">Upload clear scans for all eight required persons. Files remain private to authorized mosque staff.</p>
                </div>
                <span class="k-pill k-pill-sage">${app.documents.filter(d => d.status === 'Verified').length} / 8 Verified</span>
              </div>
              <div class="k-grid-2">
                ${app.documents.map(d => `
                  <div class="k-card-cream" style="display:flex; flex-direction:column; gap:0.5rem;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
                      <div>
                        <div style="font-size:0.72rem; text-transform:uppercase; opacity:0.7;">${d.side}</div>
                        <div style="font-weight:700; font-size:0.95rem;">${d.label}</div>
                      </div>
                      <span class="k-pill ${d.status === 'Verified' ? 'k-pill-sage' : d.status === 'Rejected' ? 'k-pill-tomato' : d.status === 'Uploaded' ? 'k-pill-sky' : ''}">${d.status}</span>
                    </div>
                    ${d.reason ? `<div style="font-size:0.8rem; color:var(--tomato); font-weight:700;">Reason: ${d.reason}</div>` : ''}
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">
                      <span style="font-size:0.78rem; opacity:0.75;">${d.fileName || 'No file uploaded'}</span>
                      ${d.status !== 'Verified' ? `
                        <label class="k-btn k-btn-ink k-btn-sm" style="cursor:pointer;">
                          ${d.status === 'Rejected' ? 'Re-upload' : 'Upload File'}
                          <input type="file" data-doc-upload="${d.key}" style="display:none;" accept="image/*,.pdf" />
                        </label>
                      ` : ''}
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : '';

          const certSection = app.status === 'Completed' ? `
            <div class="k-card" style="background:var(--sage); margin-top:1.25rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
              <div>
                <h4 style="font-variation-settings:'wght' 700, 'wdth' 72; text-transform:uppercase; font-size:1.3rem;">Official Nikah Registration Certificate Ready</h4>
                <p style="font-size:0.9rem; margin-top:0.2rem;">Mosque staff uploaded your verified registration record.</p>
              </div>
              <div style="display:flex; gap:0.6rem; flex-wrap:wrap;">
                <button type="button" class="k-btn k-btn-ink" id="btnPreviewCert">Preview &amp; Print</button>
                <button type="button" class="k-btn k-btn-white" id="btnDownloadCert">Download Certificate</button>
              </div>
            </div>
          ` : '';

          detailHtml = `
            <div class="k-card">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:1rem;">
                <div>
                  <div style="display:flex; align-items:center; gap:0.6rem; flex-wrap:wrap;">
                    <span style="font-variation-settings:'wght' 800, 'wdth' 72; font-size:1.5rem;">${app.id}</span>
                    <span class="k-pill ${statusPillClass(app.status)}">${app.status}</span>
                  </div>
                  <p style="font-size:0.92rem; margin-top:0.4rem;">
                    Applicant: <strong>${app.applicantName}</strong> (${maskCnic(app.cnic)}) • Couple: <strong>${app.groomName} &amp; ${app.brideName}</strong>
                  </p>
                </div>
                ${app.payment.status === 'Verified' ? `<button type="button" class="k-btn" id="btnOpenReceipt">View Printable QR Receipt</button>` : ''}
              </div>

              <div class="stage-bar">${barHtml}</div>

              <div class="k-grid-4" style="padding-top:0.75rem; border-top:1.5px solid rgba(20,17,16,0.15); font-size:0.9rem;">
                <div><span class="k-label" style="opacity:0.65;">Date</span><strong>${app.date}</strong></div>
                <div><span class="k-label" style="opacity:0.65;">30-Min Slot</span><strong>${app.time}</strong></div>
                <div><span class="k-label" style="opacity:0.65;">Guests</span><strong>${app.guestCount} Attendees</strong></div>
                <div><span class="k-label" style="opacity:0.65;">Rs. 1,000 Fee</span><strong>${app.payment.status}</strong></div>
              </div>
            </div>

            ${paymentSection}
            ${docsSection}
            ${certSection}

            <div class="k-card" style="margin-top:1.25rem;">
              <h4 style="font-variation-settings:'wght' 700, 'wdth' 72; text-transform:uppercase; font-size:1.15rem; margin-bottom:0.85rem;">Audit &amp; Status Timeline</h4>
              <div style="display:flex; flex-direction:column; gap:0.65rem;">
                ${[...app.history].reverse().map(h => `
                  <div style="padding:0.65rem 0.85rem; background:var(--cream); border-left:4px solid var(--tomato); font-size:0.88rem;">
                    <div><strong>${h.note}</strong></div>
                    <div style="font-size:0.76rem; opacity:0.75; margin-top:0.2rem;">${h.ts} • ${h.actor} • ${h.status}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
        }

        panel.innerHTML = `
          <div class="k-card" style="margin-bottom:1.25rem;">
            <form id="trackSearchForm" style="display:flex; gap:0.6rem; flex-wrap:wrap;">
              <input id="trackInput" class="k-input" style="flex:1; min-width:14rem;" value="${trackedId}" placeholder="Enter Application ID (e.g. GJM-2026-1048)" />
              <button type="submit" class="k-btn k-btn-ink">Track Status</button>
            </form>
            <div style="margin-top:0.85rem; display:flex; flex-wrap:wrap; gap:0.45rem; align-items:center;">
              <span style="font-size:0.76rem; text-transform:uppercase; font-weight:700;">Demo Records:</span>
              ${demoPills}
            </div>
          </div>
          ${detailHtml}
        `;

        document.getElementById('trackSearchForm').addEventListener('submit', e => {
          e.preventDefault();
          trackedId = document.getElementById('trackInput').value.trim();
          renderTrackPanel();
        });

        panel.querySelectorAll('[data-load-app]').forEach(b => {
          b.addEventListener('click', () => {
            trackedId = b.dataset.loadApp;
            renderTrackPanel();
          });
        });

        if (app) {
          const payForm = document.getElementById('payProofForm');
          if (payForm) {
            payForm.addEventListener('submit', e => {
              e.preventDefault();
              const method = document.getElementById('pMethod').value;
              const ref = document.getElementById('pRef').value.trim();
              const fInput = document.getElementById('pFile');
              const fname = fInput.files && fInput.files[0] ? fInput.files[0].name : `${method.toLowerCase().replace(/\s+/g, '_')}_proof.jpg`;
              const ts = nowStr();
              app.status = 'PaymentProofSubmitted';
              app.payment = { status: 'Submitted', method, ref, file: fname, reason: '' };
              app.history.push({ ts, actor: 'Applicant', status: 'PaymentProofSubmitted', note: `Uploaded ${method} proof (Ref: ${ref}).` });
              state.notifications.unshift({ ts, appId: app.id, channel: 'Email & WhatsApp', to: app.mobile, msg: `Payment proof received for ${app.id}. Pending Finance Admin review.`, status: 'Delivered' });
              saveState();
              showToast('Payment proof uploaded for Finance Admin verification.');
              renderTrackPanel();
            });
          }

          panel.querySelectorAll('[data-doc-upload]').forEach(inp => {
            inp.addEventListener('change', () => {
              const key = inp.dataset.docUpload;
              const fname = inp.files && inp.files[0] ? inp.files[0].name : `${key}_cnic.pdf`;
              const doc = app.documents.find(d => d.key === key);
              if (doc) {
                doc.status = 'Uploaded';
                doc.fileName = fname;
                doc.reason = '';
                app.history.push({ ts: nowStr(), actor: 'Applicant', status: app.status, note: `Uploaded ${doc.label} (${fname}).` });
                saveState();
                showToast(`${doc.label} uploaded for Document Admin review.`);
                renderTrackPanel();
              }
            });
          });

          const rBtn = document.getElementById('btnOpenReceipt');
          if (rBtn) rBtn.addEventListener('click', () => openReceiptModal(app));

          const pCert = document.getElementById('btnPreviewCert');
          if (pCert) pCert.addEventListener('click', () => openCertificateModal(app));

          const dCert = document.getElementById('btnDownloadCert');
          if (dCert) dCert.addEventListener('click', () => downloadCertificateFile(app));
        }
      }

      /* --- TAB 3: RULES & FAQS --- */
      function renderRulesPanel() {
        const panel = document.getElementById('panel-rules');
        panel.innerHTML = `
          <div style="display:flex; flex-direction:column; gap:1.5rem;">
            <div class="k-card">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem; margin-bottom:1.25rem;">
                <div>
                  <h3 style="font-variation-settings:'wght' 700, 'wdth' 72; font-size:1.8rem; text-transform:uppercase;">Official Mosque Nikah Instructions (13 Rules)</h3>
                  <p class="editorial-p" style="font-size:1rem;">Published from the Grand Jame Masjid Nikah Instructions and Application Form.</p>
                </div>
                <button type="button" class="k-btn k-btn-ink" id="toggleRulesLang">
                  ${rulesLang === 'en' ? 'Switch to Urdu (اردو)' : 'Switch to English'}
                </button>
              </div>
              <div style="display:flex; flex-direction:column; gap:0.65rem;">
                ${OFFICIAL_RULES.map((r, i) => `
                  <div class="k-card-cream" style="display:flex; gap:0.85rem; align-items:flex-start;">
                    <span class="k-pill k-pill-tomato">${i + 1}</span>
                    <div style="flex:1;" class="${rulesLang === 'ur' ? 'urdu-text' : ''}">
                      ${rulesLang === 'ur' ? r.ur : r.en}
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <div class="k-grid-2">
              <div>
                <h3 style="font-variation-settings:'wght' 700, 'wdth' 72; font-size:1.6rem; text-transform:uppercase; margin-bottom:1rem;">Frequently Asked Questions</h3>
                ${FAQS.map((f, idx) => `
                  <div class="faq-item ${idx === 0 ? 'open' : ''}">
                    <button type="button" class="faq-q"><span>${f.q}</span><span>+</span></button>
                    <div class="faq-a editorial-p" style="font-size:1rem;">${f.a}</div>
                  </div>
                `).join('')}
              </div>

              <div class="k-card" style="background:var(--ink); color:var(--cream); height:fit-content;">
                <span class="k-pill k-pill-tomato" style="margin-bottom:0.85rem;">Mosque Office</span>
                <h3 style="font-variation-settings:'wght' 700, 'wdth' 72; font-size:1.8rem; text-transform:uppercase;">Khateeb &amp; Registration Desk</h3>
                <p class="editorial-p" style="font-size:1.05rem; margin:0.75rem 0 1.25rem; opacity:0.9;">
                  Visit the administration office several days before your ceremony to confirm Nikah Nama details and present original CNICs.
                </p>
                <div style="display:flex; flex-direction:column; gap:0.6rem; font-size:0.92rem;">
                  <div><strong>Location:</strong> Sector C, Main Boulevard, Bahria Town, Lahore</div>
                  <div><strong>Office Timings:</strong> Monday to Sunday, 9:00 AM to 5:00 PM</div>
                  <div><strong>Phone &amp; WhatsApp:</strong> +92 (42) 3534-1800</div>
                  <div><strong>Email:</strong> nikah.registry@grandjamiamasjid.pk</div>
                </div>
              </div>
            </div>
          </div>
        `;

        document.getElementById('toggleRulesLang').addEventListener('click', () => {
          rulesLang = rulesLang === 'en' ? 'ur' : 'en';
          renderRulesPanel();
        });

        panel.querySelectorAll('.faq-q').forEach(btn => {
          btn.addEventListener('click', () => {
            btn.parentElement.classList.toggle('open');
          });
        });
      }

      /* --- TAB 4: 6-ROLE ADMIN DASHBOARD --- */
      function renderAdminPanel() {
        const panel = document.getElementById('panel-admin');
        const roleObj = ROLES.find(r => r.id === adminRole);

        const roleTabs = {
          'Super Admin': ['apps', 'payments', 'documents', 'slots', 'support', 'logs'],
          'Booking Admin': ['apps', 'slots'],
          'Finance Admin': ['payments', 'logs'],
          'Document Admin': ['documents'],
          'Support Admin': ['support', 'logs'],
          'Security / Reception': ['gate']
        }[adminRole];

        if (!roleTabs.includes(adminSubTab)) adminSubTab = roleTabs[0];

        const kpiCounts = {
          pending: state.applications.filter(a => a.status === 'PendingApproval').length,
          payQ: state.applications.filter(a => a.status === 'PaymentProofSubmitted').length,
          confirmed: state.applications.filter(a => a.payment.status === 'Verified').length,
          missingDocs: state.applications.filter(a => a.status === 'ConfirmedDocumentsPending').length,
          ready: state.applications.filter(a => a.status === 'ReadyForNikah').length,
          certP: state.applications.filter(a => a.status === 'CertificatePending').length,
          done: state.applications.filter(a => a.status === 'Completed').length
        };

        let bodyHtml = '';

        // Security / Reception Gate Scanner
        if (adminSubTab === 'gate') {
          const match = state.applications.find(a =>
            a.id.toLowerCase() === gateSearchId.toLowerCase() ||
            (a.bookingRef && a.bookingRef.toLowerCase() === gateSearchId.toLowerCase())
          );
          const valid = match && match.payment.status === 'Verified' && !['Rejected', 'Cancelled', 'NoShow'].includes(match.status);
          bodyHtml = `
            <div class="k-card" style="max-width:42rem;">
              <h3 style="font-variation-settings:'wght' 700, 'wdth' 72; font-size:1.5rem; text-transform:uppercase;">QR / Booking Reference Gate Scanner</h3>
              <p style="font-size:0.88rem; margin:0.4rem 0 1rem;">Security staff view only visit date, slot, applicant name, and guest count. CNIC scans and payment proofs remain hidden.</p>
              <div style="display:flex; gap:0.5rem; margin-bottom:1rem;">
                <input id="gateInput" class="k-input" value="${gateSearchId}" placeholder="Enter Application ID or Ref (e.g. GJM-2026-1042)" />
                <button type="button" class="k-btn k-btn-ink" id="gateVerifyBtn">Verify</button>
              </div>
              <div class="k-card-cream" style="background:${valid ? 'var(--sage)' : 'var(--pink)'};">
                <div style="font-variation-settings:'wght' 800, 'wdth' 72; font-size:1.2rem; text-transform:uppercase; margin-bottom:0.5rem;">
                  ${valid ? 'VALID ENTRY CONFIRMED' : 'UNVERIFIED / NOT CONFIRMED'}
                </div>
                ${match ? `
                  <div style="font-size:0.9rem; line-height:1.6;">
                    <div><strong>Application ID:</strong> ${match.id} ${match.bookingRef ? `(${match.bookingRef})` : ''}</div>
                    <div><strong>Applicant:</strong> ${match.applicantName}</div>
                    <div><strong>Visit Date &amp; Slot:</strong> ${match.date} at ${match.time}</div>
                    <div><strong>Approved Guests:</strong> ${match.guestCount}</div>
                  </div>
                ` : '<p>No record matched this ID.</p>'}
              </div>
            </div>
          `;
        }

        // Applications & Ceremony Queue
        if (adminSubTab === 'apps') {
          const filtered = state.applications.filter(a =>
            `${a.id} ${a.applicantName} ${a.groomName} ${a.brideName} ${a.status}`.toLowerCase().includes(adminSearch.toLowerCase())
          );
          bodyHtml = `
            <div style="display:flex; gap:0.75rem; flex-wrap:wrap; margin-bottom:1rem;">
              <input id="admSearch" class="k-input" style="max-width:24rem; background:var(--white);" value="${adminSearch}" placeholder="Search ID, name, couple, status..." />
              <input id="admReason" class="k-input" style="max-width:24rem; background:var(--white);" placeholder="Reason for rejection or requested changes..." />
            </div>
            <div class="k-table-wrap">
              <table class="k-table">
                <thead><tr><th>ID &amp; Status</th><th>Applicant &amp; Couple</th><th>Date / Slot</th><th>Actions</th></tr></thead>
                <tbody>
                  ${filtered.map(a => `
                    <tr>
                      <td>
                        <div><strong>${a.id}</strong></div>
                        <span class="k-pill ${statusPillClass(a.status)}" style="margin-top:0.25rem;">${a.status}</span>
                      </td>
                      <td>
                        <div><strong>${a.applicantName}</strong> (${maskCnic(a.cnic)})</div>
                        <div style="font-size:0.8rem; opacity:0.8;">${a.groomName} &amp; ${a.brideName} • ${a.guestCount} guests</div>
                      </td>
                      <td><strong>${a.date}</strong><br/>${a.time}</td>
                      <td>
                        <div style="display:flex; flex-wrap:wrap; gap:0.35rem;">
                          ${a.status === 'PendingApproval' ? `
                            <button class="k-btn k-btn-sage k-btn-sm" data-act="approve" data-id="${a.id}">Approve</button>
                            <button class="k-btn k-btn-white k-btn-sm" data-act="changes" data-id="${a.id}">Request Changes</button>
                            <button class="k-btn k-btn-sm" data-act="reject" data-id="${a.id}">Reject</button>
                          ` : ''}
                          ${a.status === 'ReadyForNikah' && !a.arrived ? `<button class="k-btn k-btn-ink k-btn-sm" data-act="arrived" data-id="${a.id}">Mark Arrived</button>` : ''}
                          ${a.status === 'ReadyForNikah' ? `
                            <button class="k-btn k-btn-sage k-btn-sm" data-act="conducted" data-id="${a.id}">Mark Conducted</button>
                            <button class="k-btn k-btn-white k-btn-sm" data-act="noshow" data-id="${a.id}">No-Show</button>
                          ` : ''}
                          ${a.status === 'CertificatePending' ? `<button class="k-btn k-btn-sm" data-act="uploadCert" data-id="${a.id}">Upload Certificate</button>` : ''}
                          ${a.payment.status === 'Verified' ? `<button class="k-btn k-btn-white k-btn-sm" data-act="receipt" data-id="${a.id}">Receipt</button>` : ''}
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `;
        }

        // Payments Queue
        if (adminSubTab === 'payments') {
          const payList = state.applications.filter(a => ['ApprovedPaymentPending', 'PaymentProofSubmitted', 'PaymentRejected', 'ConfirmedDocumentsPending'].includes(a.status));
          bodyHtml = `
            <div style="margin-bottom:1rem;">
              <input id="admReason" class="k-input" style="max-width:26rem; background:var(--white);" placeholder="Rejection reason if declining payment proof..." />
            </div>
            <div style="display:flex; flex-direction:column; gap:0.85rem;">
              ${payList.map(a => `
                <div class="k-card" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
                  <div>
                    <div style="display:flex; gap:0.5rem; align-items:center;"><strong>${a.id}</strong> <span class="k-pill ${statusPillClass(a.status)}">${a.status}</span></div>
                    <div style="font-size:0.9rem; margin-top:0.3rem;">${a.applicantName} • Method: <strong>${a.payment.method || 'None'}</strong> • Ref: <strong>${a.payment.ref || 'None'}</strong> • File: ${a.payment.file || 'None'}</div>
                  </div>
                  <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
                    ${a.status === 'PaymentProofSubmitted' ? `
                      <button class="k-btn k-btn-sage k-btn-sm" data-act="verifyPay" data-id="${a.id}">Verify Payment</button>
                      <button class="k-btn k-btn-sm" data-act="rejectPay" data-id="${a.id}">Reject Proof</button>
                    ` : ''}
                    ${a.status === 'ApprovedPaymentPending' ? `<button class="k-btn k-btn-ink k-btn-sm" data-act="cashPay" data-id="${a.id}">Record Cash Rs. 1,000</button>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          `;
        }

        // Documents Queue
        if (adminSubTab === 'documents') {
          const docApps = state.applications.filter(a => a.payment.status === 'Verified');
          bodyHtml = `
            <div style="margin-bottom:1rem;">
              <input id="admReason" class="k-input" style="max-width:26rem; background:var(--white);" placeholder="Rejection reason for individual CNIC..." />
            </div>
            <div style="display:flex; flex-direction:column; gap:1rem;">
              ${docApps.map(a => `
                <div class="k-card">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.85rem;">
                    <strong>${a.id} • ${a.groomName} &amp; ${a.brideName}</strong>
                    <span class="k-pill ${statusPillClass(a.status)}">${a.status}</span>
                  </div>
                  <div class="k-grid-4">
                    ${a.documents.map(d => `
                      <div class="k-card-cream" style="display:flex; flex-direction:column; gap:0.4rem;">
                        <div style="font-weight:700; font-size:0.82rem;">${d.label}</div>
                        <span class="k-pill ${d.status === 'Verified' ? 'k-pill-sage' : d.status === 'Rejected' ? 'k-pill-tomato' : ''}" style="width:fit-content;">${d.status}</span>
                        <div style="font-size:0.74rem; opacity:0.75; word-break:break-all;">${d.fileName || 'Missing'}</div>
                        ${d.status !== 'Missing' && d.status !== 'Verified' ? `
                          <div style="display:flex; gap:0.3rem; margin-top:0.2rem;">
                            <button class="k-btn k-btn-sage k-btn-sm" style="flex:1; padding:0.3rem;" data-doc-act="Verified" data-id="${a.id}" data-key="${d.key}">Verify</button>
                            <button class="k-btn k-btn-sm" style="flex:1; padding:0.3rem;" data-doc-act="Rejected" data-id="${a.id}" data-key="${d.key}">Reject</button>
                          </div>
                        ` : ''}
                      </div>
                    `).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
          `;
        }

        // Slot Blocker
        if (adminSubTab === 'slots') {
          bodyHtml = `
            <div class="k-card">
              <div class="k-grid-2" style="margin-bottom:1rem;">
                <div><label class="k-label">Select Date to Manage</label><input type="date" id="blkDateInput" class="k-input" value="${adminBlockDate}" /></div>
                <div><label class="k-label">Block Reason</label><input id="blkReasonInput" class="k-input" value="Mosque Administrative Block" /></div>
              </div>
              <div class="slot-grid">
                ${TIME_SLOTS.map(t => {
                  const st = getSlotStatus(adminBlockDate, t);
                  const isBlk = st.status === 'Blocked';
                  return `
                    <button type="button" class="slot-btn ${isBlk ? 'is-blocked' : st.status === 'Available' ? 'is-available' : 'is-confirmed'}" data-toggle-block="${t}">
                      <div style="font-weight:700; font-size:0.9rem;">${t}</div>
                      <div style="font-size:0.72rem;">${isBlk ? 'Click to Unblock' : st.status === 'Available' ? 'Click to Block' : st.status}</div>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        }

        // Support Escalations
        if (adminSubTab === 'support') {
          bodyHtml = `
            <div style="display:flex; flex-direction:column; gap:0.75rem;">
              ${state.escalations.map(e => `
                <div class="k-card" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
                  <div>
                    <div style="display:flex; gap:0.5rem; align-items:center;"><strong>${e.id}</strong> <span class="k-pill ${e.status === 'Open' ? 'k-pill-butter' : 'k-pill-sage'}">${e.status}</span> <span style="font-size:0.78rem; opacity:0.7;">${e.ts}</span></div>
                    <div style="font-size:0.95rem; margin-top:0.3rem;">${e.question}</div>
                  </div>
                  ${e.status === 'Open' ? `<button class="k-btn k-btn-sage k-btn-sm" data-resolve-esc="${e.id}">Mark Resolved</button>` : ''}
                </div>
              `).join('')}
            </div>
          `;
        }

        // Logs & CSV
        if (adminSubTab === 'logs') {
          bodyHtml = `
            <div class="k-card" style="margin-bottom:1.25rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
              <div>
                <h4 style="font-variation-settings:'wght' 700, 'wdth' 72; text-transform:uppercase;">Reports, Settings &amp; Demo Controls</h4>
                <label style="display:inline-flex; gap:0.5rem; align-items:center; margin-top:0.4rem; font-size:0.88rem; cursor:pointer;">
                  <input type="checkbox" id="toggleAdvRule" ${state.settings.enforceAdvanceRule ? 'checked' : ''} />
                  Enforce 15-day minimum advance booking rule
                </label>
              </div>
              <div style="display:flex; gap:0.6rem; flex-wrap:wrap;">
                <button type="button" class="k-btn k-btn-ink" id="btnExportCsv">Download CSV Report</button>
                <button type="button" class="k-btn k-btn-white" id="btnResetDemo">Reset Demo Data</button>
              </div>
            </div>
            <div class="k-table-wrap">
              <table class="k-table">
                <thead><tr><th>Time</th><th>App ID</th><th>Channel</th><th>Recipient</th><th>Message</th><th>Status</th></tr></thead>
                <tbody>
                  ${state.notifications.map(n => `
                    <tr><td>${n.ts}</td><td><strong>${n.appId}</strong></td><td>${n.channel}</td><td>${n.to}</td><td>${n.msg}</td><td><span class="k-pill k-pill-sage">${n.status}</span></td></tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `;
        }

        panel.innerHTML = `
          <div class="k-card" style="margin-bottom:1.25rem;">
            <div class="k-label">Active Staff Role (6-Role RBAC Switcher)</div>
            <div style="display:flex; flex-wrap:wrap; gap:0.45rem; margin-bottom:0.65rem;">
              ${ROLES.map(r => `<button type="button" class="k-btn k-btn-sm ${r.id === adminRole ? 'k-btn-ink' : 'k-btn-white'}" data-role-pick="${r.id}">${r.id}</button>`).join('')}
            </div>
            <p style="font-size:0.85rem; opacity:0.85;">${roleObj.perms}</p>
          </div>

          ${adminRole !== 'Security / Reception' ? `
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(8.5rem, 1fr)); gap:0.65rem; margin-bottom:1.25rem;">
              <div class="k-card-cream"><div class="k-label" style="font-size:0.72rem;">Pending</div><strong style="font-size:1.8rem;">${kpiCounts.pending}</strong></div>
              <div class="k-card-cream"><div class="k-label" style="font-size:0.72rem;">Pay Queue</div><strong style="font-size:1.8rem;">${kpiCounts.payQ}</strong></div>
              <div class="k-card-cream"><div class="k-label" style="font-size:0.72rem;">Confirmed</div><strong style="font-size:1.8rem;">${kpiCounts.confirmed}</strong></div>
              <div class="k-card-cream"><div class="k-label" style="font-size:0.72rem;">Missing Docs</div><strong style="font-size:1.8rem;">${kpiCounts.missingDocs}</strong></div>
              <div class="k-card-cream"><div class="k-label" style="font-size:0.72rem;">Ready</div><strong style="font-size:1.8rem;">${kpiCounts.ready}</strong></div>
              <div class="k-card-cream"><div class="k-label" style="font-size:0.72rem;">Cert Pending</div><strong style="font-size:1.8rem;">${kpiCounts.certP}</strong></div>
              <div class="k-card-cream"><div class="k-label" style="font-size:0.72rem;">Completed</div><strong style="font-size:1.8rem;">${kpiCounts.done}</strong></div>
            </div>
          ` : ''}

          <div style="display:flex; flex-wrap:wrap; gap:0.45rem; margin-bottom:1.25rem;">
            ${[
              { id: 'apps', label: 'Applications & Ceremony' },
              { id: 'payments', label: 'Payments Queue' },
              { id: 'documents', label: 'Documents (8 CNICs)' },
              { id: 'slots', label: 'Slot Blocker' },
              { id: 'gate', label: 'QR Gate Scanner' },
              { id: 'support', label: `Support (${state.escalations.filter(e => e.status === 'Open').length})` },
              { id: 'logs', label: 'Logs & CSV' }
            ].filter(t => roleTabs.includes(t.id)).map(t => `
              <button type="button" class="k-pill ${adminSubTab === t.id ? 'k-pill-tomato' : ''}" style="padding:0.45rem 0.9rem; cursor:pointer;" data-adm-sub="${t.id}">${t.label}</button>
            `).join('')}
          </div>

          ${bodyHtml}
        `;

        // Bind admin events
        panel.querySelectorAll('[data-role-pick]').forEach(b => b.addEventListener('click', () => { adminRole = b.dataset.rolePick; renderAdminPanel(); }));
        panel.querySelectorAll('[data-adm-sub]').forEach(b => b.addEventListener('click', () => { adminSubTab = b.dataset.admSub; renderAdminPanel(); }));

        const sInput = document.getElementById('admSearch');
        if (sInput) sInput.addEventListener('input', e => { adminSearch = e.target.value; renderAdminPanel(); });

        const gateBtn = document.getElementById('gateVerifyBtn');
        if (gateBtn) gateBtn.addEventListener('click', () => { gateSearchId = document.getElementById('gateInput').value.trim(); renderAdminPanel(); });

        const blkDate = document.getElementById('blkDateInput');
        if (blkDate) blkDate.addEventListener('change', e => { adminBlockDate = e.target.value; renderAdminPanel(); });

        panel.querySelectorAll('[data-toggle-block]').forEach(btn => {
          btn.addEventListener('click', () => {
            const t = btn.dataset.toggleBlock;
            const existingIdx = state.blockedSlots.findIndex(b => b.date === adminBlockDate && b.time === t);
            if (existingIdx >= 0) {
              state.blockedSlots.splice(existingIdx, 1);
              showToast(`Unblocked ${adminBlockDate} at ${t}.`);
            } else {
              const st = getSlotStatus(adminBlockDate, t);
              if (st.status !== 'Available') return;
              const reason = document.getElementById('blkReasonInput').value.trim() || 'Admin Blocked';
              state.blockedSlots.push({ id: 'b-' + Date.now(), date: adminBlockDate, time: t, reason });
              showToast(`Blocked ${adminBlockDate} at ${t}.`);
            }
            saveState();
            renderAdminPanel();
          });
        });

        panel.querySelectorAll('[data-act]').forEach(btn => {
          btn.addEventListener('click', () => {
            const app = state.applications.find(a => a.id === btn.dataset.id);
            if (!app) return;
            const act = btn.dataset.act;
            const reasonEl = document.getElementById('admReason');
            const reason = reasonEl ? reasonEl.value.trim() : '';
            const ts = nowStr();

            if (act === 'receipt') { openReceiptModal(app); return; }
            if (act === 'approve') {
              app.status = 'ApprovedPaymentPending';
              app.payment.status = 'Pending';
              app.history.push({ ts, actor: adminRole, status: app.status, note: 'Application approved. Rs. 1,000 payment instructions issued.' });
              state.notifications.unshift({ ts, appId: app.id, channel: 'Email & WhatsApp', to: app.mobile, msg: `Application ${app.id} approved. Pay Rs. 1,000 to confirm your slot.`, status: 'Delivered' });
            } else if (act === 'changes') {
              app.status = 'ChangesRequested';
              app.history.push({ ts, actor: adminRole, status: app.status, note: 'Changes requested: ' + (reason || 'Verify address and guest count.') });
            } else if (act === 'reject') {
              app.status = 'Rejected';
              app.history.push({ ts, actor: adminRole, status: app.status, note: 'Application rejected: ' + (reason || 'Policy mismatch.') + ' Slot released.' });
            } else if (act === 'verifyPay' || act === 'cashPay') {
              app.bookingRef = app.bookingRef || 'REF-' + Math.floor(10000 + Math.random() * 89999);
              app.status = 'ConfirmedDocumentsPending';
              app.payment.status = 'Verified';
              if (act === 'cashPay') { app.payment.method = 'Cash at Mosque Office'; app.payment.ref = 'CASH-' + Date.now().toString().slice(-4); }
              app.history.push({ ts, actor: adminRole, status: app.status, note: `Rs. 1,000 payment verified. Official receipt ${app.bookingRef} issued.` });
              state.notifications.unshift({ ts, appId: app.id, channel: 'Email & WhatsApp', to: app.mobile, msg: `Payment verified (${app.bookingRef}). Upload 8 CNIC copies.`, status: 'Delivered' });
            } else if (act === 'rejectPay') {
              app.status = 'PaymentRejected';
              app.payment.status = 'Rejected';
              app.payment.reason = reason || 'Transaction reference not matched in mosque account.';
              app.history.push({ ts, actor: adminRole, status: app.status, note: 'Payment rejected: ' + app.payment.reason });
            } else if (act === 'arrived') {
              app.arrived = true;
              app.history.push({ ts, actor: adminRole, status: app.status, note: 'Family arrival recorded at reception.' });
            } else if (act === 'conducted') {
              app.conducted = true;
              app.status = 'CertificatePending';
              app.history.push({ ts, actor: adminRole, status: app.status, note: 'Nikah conducted by authorized Khateeb.' });
            } else if (act === 'noshow') {
              app.status = 'NoShow';
              app.history.push({ ts, actor: adminRole, status: app.status, note: 'Marked No-Show.' });
            } else if (act === 'uploadCert') {
              app.status = 'Completed';
              app.certFile = `Nikah_Certificate_${app.id}.html`;
              app.history.push({ ts, actor: adminRole, status: app.status, note: 'Verified registration certificate uploaded.' });
              state.notifications.unshift({ ts, appId: app.id, channel: 'Email & WhatsApp', to: app.mobile, msg: `Your Nikah registration certificate for ${app.id} is ready for download.`, status: 'Delivered' });
            }
            saveState();
            showToast(`Updated ${app.id}.`);
            renderAdminPanel();
          });
        });

        panel.querySelectorAll('[data-doc-act]').forEach(btn => {
          btn.addEventListener('click', () => {
            const app = state.applications.find(a => a.id === btn.dataset.id);
            const doc = app && app.documents.find(d => d.key === btn.dataset.key);
            if (!doc) return;
            const decision = btn.dataset.docAct;
            const reasonEl = document.getElementById('admReason');
            doc.status = decision;
            doc.reason = decision === 'Rejected' ? (reasonEl && reasonEl.value.trim() ? reasonEl.value.trim() : 'Unclear scan, upload clear front and back.') : '';
            const allOk = app.documents.every(d => d.status === 'Verified');
            if (allOk && app.payment.status === 'Verified') app.status = 'ReadyForNikah';
            app.history.push({ ts: nowStr(), actor: adminRole, status: app.status, note: `${doc.label} marked ${decision}.` });
            saveState();
            showToast(`${doc.label} marked ${decision}.`);
            renderAdminPanel();
          });
        });

        panel.querySelectorAll('[data-resolve-esc]').forEach(btn => {
          btn.addEventListener('click', () => {
            const esc = state.escalations.find(e => e.id === btn.dataset.resolveEsc);
            if (esc) { esc.status = 'Resolved'; saveState(); showToast(`${esc.id} resolved.`); renderAdminPanel(); }
          });
        });

        const advToggle = document.getElementById('toggleAdvRule');
        if (advToggle) advToggle.addEventListener('change', e => { state.settings.enforceAdvanceRule = e.target.checked; saveState(); showToast('Advance booking setting updated.'); });

        const csvBtn = document.getElementById('btnExportCsv');
        if (csvBtn) csvBtn.addEventListener('click', () => {
          const rows = [['ID', 'BookingRef', 'Date', 'Slot', 'Applicant', 'Couple', 'Guests', 'Status', 'Payment']];
          state.applications.forEach(a => rows.push([a.id, a.bookingRef || '-', a.date, a.time, `"${a.applicantName}"`, `"${a.groomName} & ${a.brideName}"`, a.guestCount, a.status, a.payment.status]));
          const blob = new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url; a.download = 'grand_jame_masjid_nikah_report.csv'; a.click();
          URL.revokeObjectURL(url);
          showToast('CSV report downloaded.');
        });

        const resetBtn = document.getElementById('btnResetDemo');
        if (resetBtn) resetBtn.addEventListener('click', () => {
          state = defaultState();
          saveState();
          showToast('Demo data reset.');
          renderAdminPanel();
        });
      }

      /* ====================================================================
         D. MODALS (STAGE DETAIL, RECEIPT QR PASS, CERTIFICATE)
      ==================================================================== */
      const modalBackdrop = document.getElementById('modalBackdrop');
      const modalContent = document.getElementById('modalContent');

      function openModal(html) {
        modalContent.innerHTML = html;
        modalBackdrop.classList.add('open');
        const closeBtn = modalContent.querySelector('[data-close-modal]');
        if (closeBtn) closeBtn.addEventListener('click', closeModal);
      }

      function closeModal() {
        modalBackdrop.classList.remove('open');
      }

      modalBackdrop.addEventListener('click', e => {
        if (e.target === modalBackdrop) closeModal();
      });

      function openStageModal(idx) {
        const s = STAGE_MODALS[idx];
        if (!s) return;
        openModal(`
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:1rem;">
            <span class="k-pill k-pill-tomato">${s.badge}</span>
            <button type="button" data-close-modal style="font-size:1.6rem; line-height:1;">&times;</button>
          </div>
          <h3 style="font-variation-settings:'wght' 800, 'wdth' 72; font-size:2.4rem; text-transform:uppercase; margin:0.75rem 0 0.5rem;">${s.title}</h3>
          <p class="editorial-p" style="margin-bottom:1.1rem;">${s.body}</p>
          <ul style="padding-left:1.25rem; display:flex; flex-direction:column; gap:0.45rem; font-size:0.95rem; margin-bottom:1.5rem;">
            ${s.bullets.map(b => `<li>${b}</li>`).join('')}
          </ul>
          <div style="display:flex; gap:0.6rem; justify-content:flex-end;">
            <button type="button" class="k-btn k-btn-white" data-close-modal>Close</button>
            <button type="button" class="k-btn" id="stageModalGo">${s.cta}</button>
          </div>
        `);
        document.getElementById('stageModalGo').addEventListener('click', () => {
          closeModal();
          switchPortalTab(s.tab, true);
        });
      }

      function openReceiptModal(app) {
        const qrToken = `GJM-PASS-${app.bookingRef || app.id}`;
        openModal(`
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; border-bottom:2px solid var(--ink); padding-bottom:1rem; margin-bottom:1rem;">
            <div>
              <div style="font-family:'Yellowtail',cursive; font-size:2.2rem; color:var(--tomato); line-height:1;">Grand Masjid</div>
              <div style="font-variation-settings:'wght' 700, 'wdth' 72; text-transform:uppercase; font-size:1.1rem; margin-top:0.25rem;">Official Nikah Booking Receipt &amp; Gate Pass</div>
              <div style="font-size:0.8rem;">Sector C, Bahria Town, Lahore</div>
            </div>
            <button type="button" data-close-modal class="no-print" style="font-size:1.6rem; line-height:1;">&times;</button>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem; margin-bottom:1rem;">
            <div style="font-size:0.92rem; line-height:1.7;">
              <div><strong>Booking Reference:</strong> ${app.bookingRef || 'PENDING'}</div>
              <div><strong>Application ID:</strong> ${app.id}</div>
              <div><strong>Applicant:</strong> ${app.applicantName} (${maskCnic(app.cnic)})</div>
              <div><strong>Couple:</strong> ${app.groomName} &amp; ${app.brideName}</div>
              <div><strong>Date &amp; 30-Min Slot:</strong> ${app.date} at ${app.time}</div>
              <div><strong>Approved Guests:</strong> ${app.guestCount} Attendees</div>
              <div><strong>Fee Paid:</strong> Rs. 1,000 (${app.payment.method}, Ref: ${app.payment.ref})</div>
            </div>
            <div style="text-align:center;">
              ${buildQrSvg(qrToken)}
              <div style="font-size:0.7rem; margin-top:0.3rem;">${qrToken}</div>
            </div>
          </div>
          <div class="k-card-cream" style="font-size:0.8rem; line-height:1.5; margin-bottom:1.25rem;">
            <strong>Entry &amp; Privacy Notice:</strong> Arrive 15 minutes early with original CNICs. This QR code encodes only your booking token with zero CNIC data. Security gate acceptance follows Bahria Town Lahore security authority policy.
          </div>
          <div class="no-print" style="display:flex; gap:0.6rem; justify-content:flex-end;">
            <button type="button" class="k-btn k-btn-white" onclick="window.print()">Print Receipt</button>
            <button type="button" class="k-btn k-btn-ink" data-close-modal>Done</button>
          </div>
        `);
      }

      function openCertificateModal(app) {
        openModal(`
          <div style="border:4px double var(--ink); padding:1.5rem; background:var(--white); text-align:center;">
            <div style="font-family:'Yellowtail',cursive; font-size:2.4rem; color:var(--tomato);">Grand Jame Masjid</div>
            <div style="font-variation-settings:'wght' 800, 'wdth' 72; text-transform:uppercase; font-size:1.4rem; margin-top:0.25rem;">Nikah Registration Certificate Record</div>
            <p class="editorial-p" style="margin:1rem 0;">This record confirms that the Nikah ceremony between <strong>${app.groomName}</strong> and <strong>${app.brideName}</strong> took place at Grand Jame Masjid Bahria Town Lahore on <strong>${app.date}</strong> (${app.time}).</p>
            <div style="font-size:0.88rem; margin-bottom:1.25rem;">Application ID: <strong>${app.id}</strong> • Booking Ref: <strong>${app.bookingRef}</strong></div>
            <div class="no-print" style="display:flex; gap:0.6rem; justify-content:center;">
              <button type="button" class="k-btn k-btn-ink" onclick="window.print()">Print Certificate</button>
              <button type="button" class="k-btn k-btn-white" data-close-modal>Close</button>
            </div>
          </div>
        `);
      }

      function downloadCertificateFile(app) {
        const docHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Nikah Certificate ${app.id}</title></head><body style="font-family:Georgia,serif;padding:40px;max-width:720px;margin:auto;border:4px double #141110;"><h1>Grand Jame Masjid Bahria Town Lahore</h1><h2>Nikah Registration Certificate Record</h2><p>Couple: <strong>${app.groomName} &amp; ${app.brideName}</strong></p><p>Date &amp; Slot: ${app.date} at ${app.time}</p><p>Application ID: ${app.id} | Booking Ref: ${app.bookingRef}</p></body></html>`;
        const blob = new Blob([docHtml], { type: 'text/html;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `Nikah_Certificate_${app.id}.html`; a.click();
        URL.revokeObjectURL(url);
        showToast('Certificate file downloaded.');
      }

      /* ====================================================================
         E. GROUNDED MOSQUE ASSISTANT CHATBOT
      ==================================================================== */
      const chatFab = document.getElementById('chatFab');
      const chatDrawer = document.getElementById('chatDrawer');
      const chatMessages = document.getElementById('chatMessages');

      function appendChat(sender, text, escalateQuestion = null) {
        const div = document.createElement('div');
        div.className = 'chat-bubble ' + sender;
        div.textContent = text;
        chatMessages.appendChild(div);
        if (escalateQuestion) {
          const btn = document.createElement('button');
          btn.className = 'k-btn k-btn-ink k-btn-sm';
          btn.style.alignSelf = 'flex-start';
          btn.textContent = 'Escalate to WhatsApp / Support Desk';
          btn.addEventListener('click', () => {
            const escId = 'ESC-' + (102 + state.escalations.length);
            state.escalations.unshift({ id: escId, ts: nowStr(), question: escalateQuestion, appId: trackedId, status: 'Open' });
            saveState();
            showToast(`Escalation ${escId} logged in Admin Support Queue.`);
            btn.disabled = true;
            btn.textContent = `Sent to Support (${escId})`;
          });
          chatMessages.appendChild(btn);
        }
        chatMessages.scrollTop = chatMessages.scrollHeight;
      }

      function answerBot(raw) {
        const q = raw.toLowerCase();
        if (q.includes('approve') || q.includes('verify my')) {
          return { text: 'Mosque administrators review applications and verify payments. This assistant provides official mosque instructions only.' };
        }
        if (q.includes('fee') || q.includes('kitni') || q.includes('1000') || q.includes('pay')) {
          return { text: 'The official Nikah booking fee is Rs. 1,000. After Booking Admin approves your application, pay via EasyPaisa, SadaPay, Meezan Bank transfer, or cash at the mosque office, then upload your proof.' };
        }
        if (q.includes('cnic') || q.includes('document') || q.includes('8')) {
          return { text: 'Upload eight CNIC copies: four from the groom side (Groom, Father, 2 Witnesses) and four from the bride side (Bride, Father or Wali, 2 Witnesses). Bring original CNICs on ceremony day.' };
        }
        if (q.includes('photo') || q.includes('video') || q.includes('camera')) {
          return { text: 'Joint photography and videography of the bride and groom are prohibited. Mosque staff permit limited photos during Nikah signing only.' };
        }
        if (q.includes('food') || q.includes('flower') || q.includes('khana')) {
          return { text: 'No food, drinks, or flowers are permitted inside the mosque hall.' };
        }
        if (q.includes('15') || q.includes('slot') || q.includes('time') || q.includes('30')) {
          return { text: 'Each Nikah slot lasts 30 minutes. Book at least 15 days before your ceremony date.' };
        }
        if (q.includes('cert')) {
          return { text: 'Mosque staff upload your verified registration certificate to the Track Application tab, usually within 3 to 4 working days after the ceremony.' };
        }
        return {
          text: 'I do not have an official policy answer for that question. Send it directly to the Mosque Support Desk so staff can respond.',
          escalate: raw
        };
      }

      appendChat('bot', 'Assalam-o-Alaikum. Ask about Grand Jame Masjid Nikah fees, 15-day advance booking, 8 CNICs, photography rules, or timings in English or Roman Urdu.');

      chatFab.addEventListener('click', () => chatDrawer.classList.toggle('open'));
      document.getElementById('chatClose').addEventListener('click', () => chatDrawer.classList.remove('open'));
      document.getElementById('chatForm').addEventListener('submit', e => {
        e.preventDefault();
        const inp = document.getElementById('chatInput');
        const txt = inp.value.trim();
        if (!txt) return;
        appendChat('user', txt);
        const res = answerBot(txt);
        appendChat('bot', res.text, res.escalate || null);
        inp.value = '';
      });
      document.querySelectorAll('[data-chat-chip]').forEach(c => {
        c.addEventListener('click', () => {
          const txt = c.dataset.chatChip;
          appendChat('user', txt);
          const res = answerBot(txt);
          appendChat('bot', res.text, res.escalate || null);
        });
      });

      /* ====================================================================
         AUTH ACCOUNT OVERLAY
      ==================================================================== */
      const AUTH_KEY = 'gjm_bahria_account_v1';
      const authOverlay = document.getElementById('authOverlay');
      const authCard = document.getElementById('authCard');
      const authMarqueeTrack = document.getElementById('authMarqueeTrack');

      function loadAccount() {
        try { return JSON.parse(localStorage.getItem(AUTH_KEY)) || null; } catch (e) { return null; }
      }

      let signedAccount = loadAccount();

      function buildAuthMarquee() {
        if (!authMarqueeTrack || authMarqueeTrack.children.length) return;
        for (let block = 0; block < 2; block++) {
          const blockEl = document.createElement('div');
          blockEl.className = 'auth-marquee-block';
          for (let row = 0; row < 7; row++) {
            const rowEl = document.createElement('div');
            rowEl.className = 'auth-marquee-row';
            rowEl.textContent = 'BAHRIA BAHRIA BAHRIA BAHRIA';
            blockEl.appendChild(rowEl);
          }
          authMarqueeTrack.appendChild(blockEl);
        }
      }

      function setAuthMode(mode) {
        authCard.dataset.authMode = mode;
        document.getElementById('loginForm').classList.toggle('active', mode === 'login');
        document.getElementById('signupForm').classList.toggle('active', mode === 'signup');
        authCard.querySelectorAll('.auth-form').forEach(form => {
          form.querySelectorAll('input, button').forEach(control => {
            control.tabIndex = form.classList.contains('active') ? 0 : -1;
          });
        });
      }

      function openAuth(mode = 'login') {
        buildAuthMarquee();
        setAuthMode(mode);
        authOverlay.classList.add('open');
        authOverlay.setAttribute('aria-hidden', 'false');
        if (window._lenis) window._lenis.stop();
      }

      function closeAuth() {
        authOverlay.classList.remove('open');
        authOverlay.setAttribute('aria-hidden', 'true');
        if (window._lenis) window._lenis.start();
      }

      let isWiping = false;
      function runPageWipe(onMidpoint) {
        const wipe = document.getElementById('loadWipe');
        const path = document.getElementById('wipePath');
        if (isWiping) return;
        if (prefersReduced || typeof window.gsap === 'undefined' || typeof window.DrawSVGPlugin === 'undefined') {
          if (typeof onMidpoint === 'function') onMidpoint();
          return;
        }
        isWiping = true;
        wipe.removeAttribute('data-transition-ready');
        wipe.style.display = 'block';
        wipe.style.pointerEvents = 'auto';

        gsap.set(path, { drawSVG: '0% 0%', strokeWidth: '5%' });
        const tl = gsap.timeline({
          onComplete: () => {
            gsap.set(path, { strokeWidth: 0 });
            wipe.style.display = 'none';
            wipe.style.pointerEvents = 'none';
            wipe.setAttribute('data-transition-ready', 'true');
            isWiping = false;
          }
        });
        tl.to(path, {
          drawSVG: '0% 100%',
          strokeWidth: '35%',
          duration: 0.65,
          ease: 'power2.inOut'
        });
        tl.add(() => {
          if (typeof onMidpoint === 'function') onMidpoint();
        });
        tl.to({}, { duration: 0.12 });
        tl.to(path, {
          drawSVG: '100% 100%',
          strokeWidth: '5%',
          duration: 1,
          ease: 'power1.inOut'
        });
      }

      function openAuthView(mode = 'login') { openAuth(mode); }
      function closeAuthView() { closeAuth(); }

      function prefillBookingAccount(account) {
        if (!account) return;
        ['bAppName', 'bEmail', 'bMobile', 'bCnic'].forEach(id => {
          const input = document.getElementById(id);
          if (!input) return;
          if (id === 'bAppName') input.value = account.name || '';
          if (id === 'bEmail') input.value = account.email || '';
          if (id === 'bMobile') input.value = account.mobile || '';
          if (id === 'bCnic') input.value = account.cnic || '';
        });
      }

      function renderNavAccount() {
        const navAuth = document.getElementById('navAuth');
        if (!navAuth) return;
        if (signedAccount) {
          navAuth.innerHTML = `
            <button type="button" class="nav-auth-login" id="signedUserName">${signedAccount.name}</button>
            <button type="button" class="nav-auth-signup" id="navSignOut">Sign Out</button>
          `;
          document.getElementById('navSignOut').addEventListener('click', () => {
            signedAccount = null;
            localStorage.removeItem(AUTH_KEY);
            renderNavAccount();
            ['bAppName', 'bEmail', 'bMobile', 'bCnic'].forEach(id => {
              const input = document.getElementById(id);
              if (input) input.value = '';
            });
            showToast('Signed out successfully.');
          });
        } else {
          navAuth.innerHTML = `
            <button type="button" class="nav-auth-login" data-auth-open="login">Login</button>
            <button type="button" class="nav-auth-signup" data-auth-open="signup">Sign Up</button>
          `;
          navAuth.querySelectorAll('[data-auth-open]').forEach(button => {
            button.addEventListener('click', () => runPageWipe(() => openAuthView(button.dataset.authOpen)));
          });
        }
        prefillBookingAccount(signedAccount);
      }

      document.querySelectorAll('[data-auth-open]').forEach(button => {
        button.addEventListener('click', () => runPageWipe(() => openAuthView(button.dataset.authOpen)));
      });
      document.querySelectorAll('[data-auth-mode-switch]').forEach(button => {
        button.addEventListener('click', () => setAuthMode(button.dataset.authModeSwitch));
      });
      document.querySelectorAll('[data-password-toggle]').forEach(button => {
        button.addEventListener('click', () => {
          const input = document.getElementById(button.dataset.passwordToggle);
          const showing = input.type === 'text';
          input.type = showing ? 'password' : 'text';
          button.textContent = showing ? 'Show' : 'Hide';
          button.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
        });
      });
      document.getElementById('authBack').addEventListener('click', () => runPageWipe(closeAuthView));
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && authOverlay.classList.contains('open')) runPageWipe(closeAuthView);
      });
      document.getElementById('forgotPassword').addEventListener('click', () => {
        document.getElementById('loginMessage').textContent = 'Contact the Mosque Office or use the WhatsApp Support Desk to reset your account.';
      });

      document.getElementById('loginForm').addEventListener('submit', e => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value;
        const message = document.getElementById('loginMessage');
        if (!email || !password) {
          message.className = 'auth-message';
          message.textContent = 'Enter your email address and password.';
          return;
        }
        const account = signedAccount || { name: email.split('@')[0], email, mobile: '', cnic: '' };
        signedAccount = account;
        localStorage.setItem(AUTH_KEY, JSON.stringify(account));
        message.className = 'auth-message success';
        message.textContent = 'Sign-in successful.';
        renderNavAccount();
        setTimeout(() => {
          runPageWipe(() => {
            closeAuthView();
            switchPortalTab('book', true);
            prefillBookingAccount(account);
          });
        }, 700);
      });

      document.getElementById('signupForm').addEventListener('submit', e => {
        e.preventDefault();
        const account = {
          name: document.getElementById('signupName').value.trim(),
          email: document.getElementById('signupEmail').value.trim(),
          mobile: document.getElementById('signupMobile').value.trim(),
          cnic: document.getElementById('signupCnic').value.trim(),
          password: document.getElementById('signupPassword').value
        };
        const message = document.getElementById('signupMessage');
        if (!account.name || !account.email || !account.mobile || !account.cnic || account.password.length < 8) {
          message.className = 'auth-message';
          message.textContent = 'Complete every field and use a password with at least 8 characters.';
          return;
        }
        signedAccount = account;
        localStorage.setItem(AUTH_KEY, JSON.stringify(account));
        message.className = 'auth-message success';
        message.textContent = 'Account created successfully.';
        renderNavAccount();
        setTimeout(() => {
          runPageWipe(() => {
            closeAuthView();
            switchPortalTab('book', true);
            prefillBookingAccount(account);
          });
        }, 700);
      });
      renderNavAccount();

      /* ====================================================================
         F. PORTAL & NAV EVENT WIRING
      ==================================================================== */
      document.querySelectorAll('[data-tab-btn]').forEach(b => b.addEventListener('click', () => switchPortalTab(b.dataset.tabBtn, false)));
      document.querySelectorAll('[data-portal-tab]').forEach(el => {
        el.addEventListener('click', e => {
          e.preventDefault();
          switchPortalTab(el.dataset.portalTab, true);
        });
      });
      document.querySelectorAll('[data-footer-action]').forEach(el => {
        el.addEventListener('click', e => {
          const action = el.dataset.footerAction;
          if (action === 'tab') {
            e.preventDefault();
            switchPortalTab(el.dataset.footerTab, true);
          } else if (action === 'top') {
            e.preventDefault();
            if (window._lenis) window._lenis.scrollTo(0, { duration: 1.2 });
            else window.scrollTo({ top: 0, behavior: 'smooth' });
          } else if (action === 'assistant') {
            e.preventDefault();
            chatDrawer.classList.add('open');
            document.getElementById('chatInput').focus();
          }
        });
      });
      document.querySelectorAll('[data-stage-modal]').forEach(el => {
        el.addEventListener('click', () => openStageModal(Number(el.dataset.stageModal)));
      });

      updateBadges();
      renderActivePanel();
      prefillBookingAccount(signedAccount);

      /* ====================================================================
         G. EXACT KOLIBRIE MOTION & INTERACTIONS (GSAP 3.13 + LENIS 1.3.17)
      ==================================================================== */
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const hasFineHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

      if (typeof window.gsap === 'undefined') {
        clearTimeout(failsafeTimer);
        forceRevealAll();
        return;
      }

      // Safe plugin registration
      if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
      if (window.SplitText) gsap.registerPlugin(SplitText);
      if (window.DrawSVGPlugin) gsap.registerPlugin(DrawSVGPlugin);
      if (window.InertiaPlugin) gsap.registerPlugin(InertiaPlugin);

      // 6.1 Lenis Smooth Scroll
      let lenis = null;
      if (!prefersReduced && typeof window.Lenis !== 'undefined') {
        lenis = new Lenis({ lerp: 0.165, wheelMultiplier: 1.25 });
        window._lenis = lenis;
        if (window.ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(time => lenis.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
      }

      document.querySelectorAll('[data-lenis-link]').forEach(link => {
        link.addEventListener('click', e => {
          const href = link.getAttribute('href');
          if (!href || !href.startsWith('#')) return;
          const target = document.querySelector(href);
          if (!target) return;
          e.preventDefault();
          if (lenis) lenis.scrollTo(target, { duration: 1.4 });
          else target.scrollIntoView({ behavior: 'smooth' });
        });
      });

      // 6.5 Draw Underline (6 exact hand-drawn variants)
      const UNDERLINE_PATHS = [
        'M5 20.9999C26.7762 16.2245 49.5532 11.5572 71.7979 14.6666C84.9553 16.5057 97.0392 21.8432 109.987 24.3888C116.413 25.6523 123.012 25.5143 129.042 22.6388C135.981 19.3303 142.586 15.1422 150.092 13.3333C156.799 11.7168 161.702 14.6225 167.887 16.8333C181.562 21.7212 194.975 22.6234 209.252 21.3888C224.678 20.0548 239.912 17.991 255.42 18.3055C272.027 18.6422 288.409 18.867 305 17.9999',
        'M5 24.2592C26.233 20.2879 47.7083 16.9968 69.135 13.8421C98.0469 9.5853 128.407 4.02322 158.059 5.14674C172.583 5.69708 187.686 8.66104 201.598 11.9696C207.232 13.3093 215.437 14.9471 220.137 18.3619C224.401 21.4596 220.737 25.6575 217.184 27.6168C208.309 32.5097 197.199 34.281 186.698 34.8486C183.159 35.0399 147.197 36.2657 155.105 26.5837C158.11 22.9053 162.993 20.6229 167.764 18.7924C178.386 14.7164 190.115 12.1115 201.624 10.3984C218.367 7.90626 235.528 7.06127 252.521 7.49276C258.455 7.64343 264.389 7.92791 270.295 8.41825C280.321 9.25056 296 10.8932 305 13.0242',
        'M5 29.5014C9.61174 24.4515 12.9521 17.9873 20.9532 17.5292C23.7742 17.3676 27.0987 17.7897 29.6575 19.0014C33.2644 20.7093 35.6481 24.0004 39.4178 25.5014C48.3911 29.0744 55.7503 25.7731 63.3048 21.0292C67.9902 18.0869 73.7668 16.1366 79.3721 17.8903C85.1682 19.7036 88.2173 26.2464 94.4121 27.2514C102.584 28.5771 107.023 25.5064 113.276 20.6125C119.927 15.4067 128.83 12.3333 137.249 15.0014C141.418 16.3225 143.116 18.7528 146.581 21.0014C149.621 22.9736 152.78 23.6197 156.284 24.2514C165.142 25.8479 172.315 17.5185 179.144 13.5014C184.459 10.3746 191.785 8.74853 195.868 14.5292C199.252 19.3205 205.597 22.9057 211.621 22.5014C215.553 22.2374 220.183 17.8356 222.979 15.5569C225.4 13.5845 227.457 11.1105 230.742 10.5292C232.718 10.1794 234.784 12.9691 236.164 14.0014C238.543 15.7801 240.717 18.4775 243.356 19.8903C249.488 23.1729 255.706 21.2551 261.079 18.0014C266.571 14.6754 270.439 11.5202 277.146 13.6125C280.725 14.7289 283.221 17.209 286.393 19.0014C292.321 22.3517 298.255 22.5014 305 22.5014',
        'M17.0039 32.6826C32.2307 32.8412 47.4552 32.8277 62.676 32.8118C67.3044 32.807 96.546 33.0555 104.728 32.0775C113.615 31.0152 104.516 28.3028 102.022 27.2826C89.9573 22.3465 77.3751 19.0254 65.0451 15.0552C57.8987 12.7542 37.2813 8.49399 44.2314 6.10216C50.9667 3.78422 64.2873 5.81914 70.4249 5.96641C105.866 6.81677 141.306 7.58809 176.75 8.59886C217.874 9.77162 258.906 11.0553 300 14.4892',
        'M4.99805 20.9998C65.6267 17.4649 126.268 13.845 187.208 12.8887C226.483 12.2723 265.751 13.2796 304.998 13.9998',
        'M5 29.8857C52.3147 26.9322 99.4329 21.6611 146.503 17.1765C151.753 16.6763 157.115 15.9505 162.415 15.6551C163.28 15.6069 165.074 15.4123 164.383 16.4275C161.704 20.3627 157.134 23.7551 153.95 27.4983C153.209 28.3702 148.194 33.4751 150.669 34.6605C153.638 36.0819 163.621 32.6063 165.039 32.2029C178.55 28.3608 191.49 23.5968 204.869 19.5404C231.903 11.3436 259.347 5.83254 288.793 5.12258C294.094 4.99476 299.722 4.82265 305 5.45025'
      ];
      let variantIdx = Math.floor(Math.random() * UNDERLINE_PATHS.length);

      function initDrawLines() {
        document.querySelectorAll('[data-draw-line]').forEach(el => {
          const box = el.querySelector('.draw-line-box');
          if (!box) return;
          const isAlways = el.getAttribute('data-draw-line') === 'always';

          function makeSvg() {
            const d = UNDERLINE_PATHS[variantIdx++ % UNDERLINE_PATHS.length];
            box.innerHTML = `<svg viewBox="0 0 310 40" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round"/></svg>`;
            return box.querySelector('path');
          }

          if (isAlways) {
            const path = makeSvg();
            if (window.DrawSVGPlugin && !prefersReduced) {
              gsap.fromTo(path, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.6, delay: 1.3, ease: 'power2.inOut' });
            }
            return;
          }

          let activeTween = null;
          el.addEventListener('mouseenter', () => {
            const path = makeSvg();
            if (window.DrawSVGPlugin) {
              activeTween = gsap.fromTo(path, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.5, ease: 'power2.inOut' });
            }
          });
          el.addEventListener('mouseleave', () => {
            const path = box.querySelector('path');
            if (!path) return;
            const erase = () => {
              if (window.DrawSVGPlugin) {
                gsap.to(path, { drawSVG: '100% 100%', duration: 0.5, ease: 'power2.inOut', onComplete: () => { box.innerHTML = ''; } });
              } else {
                box.innerHTML = '';
              }
            };
            if (activeTween && activeTween.isActive()) activeTween.eventCallback('onComplete', erase);
            else erase();
          });
        });
      }

      // 6.6 Cursor Proximity Font-Weight Hover
      function initFontWeightHover() {
        if (!hasFineHover || prefersReduced || !window.SplitText) return;
        const charsData = [];

        document.querySelectorAll('[data-font-weight-hover]').forEach(el => {
          if (el.parentElement.closest('[data-font-weight-hover]')) return;
          let chars = el.querySelectorAll('.char');
          if (!chars.length) {
            const split = new SplitText(el, { type: 'chars,words', charsClass: 'char' });
            chars = split.chars;
          }
          chars.forEach(ch => {
            const host = ch.closest('[data-font-weight-hover]');
            const rest = Number(host.dataset.rest || 700);
            const near = Number(host.dataset.near || 200);
            const radius = Number(host.dataset.radius || 400);
            const isAlt = host.classList.contains('alt-word');
            ch.style.setProperty('--wght', rest);
            ch.style.fontVariationSettings = isAlt
              ? `'wght' var(--wght), 'wdth' 87.5, 'opsz' 120`
              : `'wght' var(--wght), 'wdth' 72`;
            charsData.push({
              el: ch, rest, near, radius, last: rest,
              q: gsap.quickTo(ch, '--wght', { duration: 0.4, ease: 'power2.out' }),
              cx: 0, cy: 0
            });
          });
        });

        function measure() {
          const sx = window.scrollX, sy = window.scrollY;
          charsData.forEach(c => {
            const r = c.el.getBoundingClientRect();
            c.cx = r.left + r.width / 2 + sx;
            c.cy = r.top + r.height / 2 + sy;
          });
        }
        measure();

        let px = -9999, py = -9999, lastSy = window.scrollY;
        window.addEventListener('pointermove', e => { px = e.clientX + window.scrollX; py = e.clientY + window.scrollY; });
        window.addEventListener('resize', measure);
        window.addEventListener('scroll', () => {
          const dy = window.scrollY - lastSy;
          lastSy = window.scrollY;
          py += dy;
          measure();
        }, { passive: true });

        gsap.ticker.add(() => {
          for (let i = 0; i < charsData.length; i++) {
            const c = charsData[i];
            const d = Math.hypot(px - c.cx, py - c.cy);
            const f = d >= c.radius ? 0 : 1 - d / c.radius;
            const target = c.rest + (c.near - c.rest) * f;
            if (Math.abs(target - c.last) >= 1) {
              c.last = target;
              c.q(target);
            }
          }
        });
      }

      // 6.7 Hero Cursor Card
      function initHeroCursorCard() {
        if (!hasFineHover || window.innerWidth < 992) return;
        const hero = document.getElementById('hero');
        const card = document.getElementById('heroCursorCard');
        const media = document.getElementById('heroCursorMedia');
        const slides = Array.from(media.querySelectorAll('.hero-cursor-slide'));
        if (!hero || !card || !slides.length) return;

        const qX = gsap.quickTo(card, 'x', { duration: 1, ease: 'power4' });
        const qY = gsap.quickTo(card, 'y', { duration: 1, ease: 'power4' });
        const qR = gsap.quickTo(card, 'rotation', { duration: 1, ease: 'power4' });
        const qMX = gsap.quickTo(media, 'xPercent', { duration: 0.6, ease: 'power2' });
        const qMY = gsap.quickTo(media, 'yPercent', { duration: 0.7, ease: 'power2' });

        let started = false, lastX = 0, lastY = 0, travel = 0, idx = 0, settleTimer = null;

        hero.addEventListener('mousemove', e => {
          if (e.target.closest('a, button')) {
            gsap.to(card, { autoAlpha: 0, duration: 0.25, ease: 'power2.out' });
            return;
          }
          const rect = hero.getBoundingClientRect();
          const x = e.clientX - window.innerWidth / 2;
          const y = e.clientY - window.innerHeight / 2 - rect.top;

          if (!started) {
            started = true;
            lastX = x; lastY = y;
            gsap.set(card, { x, y });
            gsap.to(card, { autoAlpha: 1, duration: 0.3 });
            return;
          }
          gsap.to(card, { autoAlpha: 1, duration: 0.25, overwrite: 'auto' });

          const dx = (x - lastX) / 2;
          const dy = (y - lastY) / 2;
          qX(x); qY(y); qR((x - lastX) / 4);
          qMX(-gsap.utils.clamp(-8, 8, dx));
          qMY(-gsap.utils.clamp(-8, 8, dy));

          travel += Math.abs(dx) + Math.abs(dy);
          if (travel > 300) {
            travel = 0;
            slides[idx].classList.remove('on');
            idx = (idx + 1) % slides.length;
            slides[idx].classList.add('on');
          }
          lastX = x; lastY = y;

          clearTimeout(settleTimer);
          settleTimer = setTimeout(() => { qR(0); qMX(0); qMY(0); }, 66);
        });

        hero.addEventListener('mouseleave', () => {
          started = false; travel = 0;
          gsap.to(card, { autoAlpha: 0, duration: 0.3 });
        });
      }

      // 6.8 Client Geometric Marquee
      function initMarquee() {
        if (prefersReduced) return;
        const wrap = document.getElementById('marqueeWrap');
        const col = document.getElementById('marqueeCollection');
        if (!wrap || !col) return;
        wrap.appendChild(col.cloneNode(true));
        wrap.appendChild(col.cloneNode(true));
        const cols = wrap.querySelectorAll('.marquee-collection');
        const f = window.innerWidth <= 479 ? 0.25 : window.innerWidth <= 991 ? 0.5 : 1;
        const dur = Math.max(8, 30 * (col.offsetWidth / window.innerWidth) * f);
        gsap.set(cols, { xPercent: 0 });
        const tween = gsap.to(cols, { xPercent: -100, repeat: -1, duration: dur, ease: 'none' }).totalProgress(0.5);

        if (window.ScrollTrigger) {
          ScrollTrigger.create({
            trigger: '#heroMarquee',
            onUpdate: self => gsap.to(tween, { timeScale: self.direction === 1 ? 1 : -1, duration: 0.3 })
          });
          gsap.fromTo(wrap, { x: '10vw' }, {
            x: '-10vw', ease: 'none',
            scrollTrigger: { trigger: '#heroMarquee', start: 'top bottom', end: 'bottom top', scrub: 0 }
          });
        }
      }

      // 6.9 Pinned 3D Card Stack
      function initPinnedStack() {
        if (!window.ScrollTrigger) return;
        const mm = gsap.matchMedia();
        mm.add('(min-width: 992px)', () => {
          const slides = gsap.utils.toArray('#stackRoot .stack-slide');
          const count = slides.length;
          const depth = 120, offset = 40;
          slides.forEach((s, b) => gsap.set(s, { z: -b * depth, y: -b * offset, zIndex: count - b, autoAlpha: 1 }));

          const tl = gsap.timeline({ paused: true });
          for (let b = 0; b < count - 1; b++) {
            tl.to(slides[b], { y: '+=' + window.innerHeight * 0.9, duration: 1, ease: 'power2.in' }, b);
            tl.to(slides[b], { autoAlpha: 0, duration: 0.25, ease: 'none' }, b + 0.7);
            for (let j = b + 1; j < count; j++) {
              const C = j - b - 1;
              tl.to(slides[j], { z: -C * depth, y: -C * offset, duration: 1, ease: 'none' }, b);
            }
          }
          tl.to('#stagesBadge', { rotation: 180, duration: count - 1, ease: 'none' }, 0);

          ScrollTrigger.create({
            trigger: '#stages',
            start: 'top top',
            end: () => '+=' + window.innerHeight * 1.2 * (count - 1),
            pin: '#stagesPin',
            pinSpacing: true,
            scrub: 0.3,
            refreshPriority: 1,
            invalidateOnRefresh: true,
            onUpdate: self => tl.progress(self.progress)
          });

          if (!prefersReduced && hasFineHover) {
            const pin = document.getElementById('stagesPin');
            const root = document.getElementById('stackRoot');
            const qRX = gsap.quickTo(root, 'rotationX', { duration: 0.6, ease: 'power3' });
            const qRY = gsap.quickTo(root, 'rotationY', { duration: 0.6, ease: 'power3' });
            pin.addEventListener('mousemove', e => {
              const r = pin.getBoundingClientRect();
              qRX(-((e.clientY - r.top) / r.height - 0.5) * 6);
              qRY(((e.clientX - r.left) / r.width - 0.5) * 10);
            });
            pin.addEventListener('mouseleave', () => { qRX(0); qRY(0); });
          }
        });
      }

      // 6.10 Floating Cursor Marquee Label
      function initCursorMarquee() {
        if (!hasFineHover) return;
        const wrap = document.getElementById('cursorMarquee');
        const c1 = document.getElementById('cmCopy1');
        const c2 = document.getElementById('cmCopy2');
        const qX = gsap.quickTo(wrap, 'x', { duration: 0.4, ease: 'power3' });
        const qY = gsap.quickTo(wrap, 'y', { duration: 0.4, ease: 'power3' });
        let first = true, lastX = 0, lastY = 0, activeEl = null, pauseT = null;

        function check(x, y) {
          const hit = document.elementFromPoint(x, y);
          const target = hit ? hit.closest('[data-cursor-marquee-text]') : null;
          if (target !== activeEl) {
            activeEl = target;
            clearTimeout(pauseT);
            if (target) {
              const txt = target.getAttribute('data-cursor-marquee-text');
              const dur = Math.max(1.5, txt.length / 5) + 's';
              c1.textContent = txt; c2.textContent = txt;
              c1.style.animationDuration = dur; c2.style.animationDuration = dur;
              c1.classList.add('is-running'); c2.classList.add('is-running');
              wrap.setAttribute('data-cursor-marquee-status', 'active');
            } else {
              wrap.setAttribute('data-cursor-marquee-status', 'not-active');
              pauseT = setTimeout(() => { c1.classList.remove('is-running'); c2.classList.remove('is-running'); }, 400);
            }
          }
        }

        window.addEventListener('pointermove', e => {
          lastX = e.clientX; lastY = e.clientY;
          if (first) { first = false; gsap.set(wrap, { x: lastX, y: lastY }); }
          else { qX(lastX); qY(lastY); }
          check(lastX, lastY);
        });
        window.addEventListener('scroll', () => check(lastX, lastY), { passive: true });
      }

      // 6.11 Sanctuary Parallax & 6.12 Inertia Momentum Hover & 6.13 Dark Theme Switch
      function initSanctuarySystems() {
        if (!window.ScrollTrigger) return;

        // Dark theme switch
        document.querySelectorAll('[data-page-theme]').forEach(el => {
          ScrollTrigger.create({
            trigger: el,
            start: 'top 55%',
            end: 'bottom 45%',
            refreshPriority: -1,
            onEnter: () => document.documentElement.setAttribute('data-theme', el.dataset.pageTheme),
            onEnterBack: () => document.documentElement.setAttribute('data-theme', el.dataset.pageTheme),
            onLeave: () => document.documentElement.removeAttribute('data-theme'),
            onLeaveBack: () => document.documentElement.removeAttribute('data-theme')
          });
        });

        // Mobile alternating tops
        if (window.innerWidth <= 600) {
          const leftTops = ['1%', '17%', '33%', '49%', '65%', '81%'];
          const rightTops = ['9%', '25%', '41%', '57%', '73%', '89%'];
          document.querySelectorAll('.sanctuary-photo[data-side="left"]').forEach((p, i) => { p.style.top = leftTops[i]; });
          document.querySelectorAll('.sanctuary-photo[data-side="right"]').forEach((p, i) => { p.style.top = rightTops[i]; });
        }

        // Parallax
        if (!prefersReduced) {
          const mm = gsap.matchMedia();
          const setupParallax = k => {
            const dist = 320 * k;
            document.querySelectorAll('.sanctuary-photo').forEach(p => {
              const spd = Number(p.dataset.speed || 1);
              gsap.fromTo(p, { y: dist * spd }, {
                y: -dist * spd, ease: 'none',
                scrollTrigger: {
                  trigger: '#sanctuary',
                  start: 'clamp(top bottom)',
                  end: 'clamp(bottom top)',
                  scrub: true,
                  invalidateOnRefresh: true,
                  refreshPriority: -1
                }
              });
            });
          };
          mm.add('(min-width: 992px)', () => setupParallax(1));
          mm.add('(min-width: 480px) and (max-width: 991px)', () => setupParallax(0.5));
          mm.add('(max-width: 479px)', () => setupParallax(0.3));
        }

        // Momentum hover flick
        if (hasFineHover && !prefersReduced && window.InertiaPlugin) {
          let lx = 0, ly = 0, vx = 0, vy = 0;
          window.addEventListener('pointermove', e => {
            vx = e.clientX - lx; vy = e.clientY - ly;
            lx = e.clientX; ly = e.clientY;
          });
          document.querySelectorAll('[data-momentum-target]').forEach(target => {
            target.addEventListener('pointerenter', e => {
              const r = target.getBoundingClientRect();
              const F = e.clientX - (r.left + r.width / 2);
              const R = e.clientY - (r.top + r.height / 2);
              const torque = (F * vy - R * vx) / (Math.hypot(F, R) || 1);
              gsap.to(target, {
                inertia: {
                  x: { velocity: gsap.utils.clamp(-1080, 1080, vx * 30), end: 0 },
                  y: { velocity: gsap.utils.clamp(-1080, 1080, vy * 30), end: 0 },
                  rotation: { velocity: gsap.utils.clamp(-60, 60, torque * 20), end: 0 },
                  resistance: 200
                }
              });
            });
          });
        }
      }

      // 6.3 & 6.4 Text & Scroll Reveals
      function initReveals() {
        if (prefersReduced || !window.SplitText) {
          forceRevealAll();
          return;
        }
        // Hero text reveal
        document.querySelectorAll('[data-text-reveal]').forEach(el => {
          el.style.visibility = 'visible';
          const split = new SplitText(el, { type: 'chars,words,lines', linesClass: 'line', charsClass: 'char', mask: 'lines' });
          gsap.from(split.chars, {
            yPercent: 135, duration: 1, delay: 0.6, ease: 'expo.out', stagger: 0.0175,
            onComplete: () => document.dispatchEvent(new CustomEvent('reveal:done'))
          });
        });

        // Scroll reveal groups
        document.querySelectorAll('[data-scroll-reveal-group]').forEach(group => {
          const tl = gsap.timeline({
            scrollTrigger: { trigger: group, start: 'top 85%', once: true }
          });
          group.querySelectorAll('[data-scroll-reveal]').forEach((el, idx) => {
            const mode = el.getAttribute('data-scroll-reveal');
            el.style.visibility = 'visible';
            if (mode === 'element') {
              tl.from(el, { y: 24, autoAlpha: 0, duration: 0.8, ease: 'expo.out' }, idx * 0.12);
            } else {
              const split = new SplitText(el, {
                type: mode === 'chars' ? 'chars,words,lines' : 'lines,words',
                linesClass: 'line', charsClass: 'char', mask: 'lines'
              });
              const targets = mode === 'chars' ? split.chars : split.lines;
              tl.from(targets, { yPercent: 135, duration: 1, ease: 'expo.out', stagger: mode === 'chars' ? 0.0175 : 0.07 }, idx * 0.12);
            }
          });
        });
      }

      // 6.2 Load Sequence
      function startPage() {
        clearTimeout(failsafeTimer);
        document.documentElement.setAttribute('data-page-ready', 'true');

        if (prefersReduced) {
          forceRevealAll();
          initDrawLines();
          initHeroCursorCard();
          initPinnedStack();
          initCursorMarquee();
          initSanctuarySystems();
          return;
        }

        const wipe = document.getElementById('loadWipe');
        const path = document.getElementById('wipePath');
        const mainEl = document.querySelector('main');

        const tl = gsap.timeline();
        if (window.DrawSVGPlugin && path) {
          wipe.style.display = 'block';
          wipe.style.pointerEvents = 'auto';
          tl.set(mainEl, { autoAlpha: 0 }, 0)
            .set(path, { drawSVG: '0% 100%', strokeWidth: '30%' }, 0)
            .addLabel('reveal', 0.4)
            .set(mainEl, { autoAlpha: 1 }, 'reveal')
            .call(() => {
              initReveals();
              initDrawLines();
              initHeroCursorCard();
              initMarquee();
              initPinnedStack();
              initCursorMarquee();
              initSanctuarySystems();
              setTimeout(initFontWeightHover, 1200);
            }, null, 'reveal')
            .to(path, {
              drawSVG: '100% 100%',
              strokeWidth: '5%',
              duration: 1.25,
              ease: 'power1.inOut',
              onComplete: () => {
                wipe.style.display = 'none';
                wipe.style.pointerEvents = 'none';
                gsap.set(path, { strokeWidth: 0 });
                wipe.setAttribute('data-transition-ready', 'true');
              }
            }, 'reveal');
        } else {
          forceRevealAll();
          initReveals();
          initDrawLines();
          initHeroCursorCard();
          initMarquee();
          initPinnedStack();
          initCursorMarquee();
          initSanctuarySystems();
          setTimeout(initFontWeightHover, 1200);
        }
      }

      Promise.race([
        document.fonts ? document.fonts.ready : Promise.resolve(),
        new Promise(res => setTimeout(res, 1500))
      ]).then(startPage);
    })();
