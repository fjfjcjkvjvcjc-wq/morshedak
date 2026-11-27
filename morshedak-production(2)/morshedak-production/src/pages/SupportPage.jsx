import React, { useState } from 'react';
import { Phone, MessageCircle, Mail, ChevronDown, Send, CheckCircle2 } from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { SUPPORT_FAQS } from '../data/initialData.js';

export default function SupportPage() {
  const { user, profile, demoMode } = useAuth();
  const [openFaq, setOpenFaq] = useState(0);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    setSending(true);
    setSent(false);
    try {
      const payload = {
        uid: user?.uid || 'demo-user',
        userName: profile?.name || 'مستخدم مرشدك',
        userPhone: profile?.phone || '',
        subject: subject.trim(),
        message: message.trim(),
        status: 'open',
        createdAtISO: new Date().toISOString(),
      };
      if (demoMode || !db) {
        const list = JSON.parse(localStorage.getItem('morshedak_tickets') || '[]');
        localStorage.setItem('morshedak_tickets', JSON.stringify([{ id: `t_${Date.now()}`, ...payload }, ...list]));
      } else {
        await addDoc(collection(db, 'support_tickets'), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setSubject('');
      setMessage('');
      setSent(true);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F172A]">المساعدة والدعم الفني</h1>
        <p className="text-xs text-[#475569] mt-0.5">
          تصفح الأسئلة الشائعة أو تواصل معنا مباشرة وسنرد عليك في أقرب وقت
        </p>
      </div>

      {/* قنوات التواصل السريعة */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <a
          href="tel:+201000000000"
          className="medical-card p-4 flex items-center gap-3 hover:border-[#0F6CBD]/40 transition"
        >
          <div className="w-11 h-11 rounded-xl bg-[#0F6CBD]/10 text-[#0F6CBD] flex items-center justify-center">
            <Phone className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-[#475569]">اتصال هاتفي</div>
            <div className="font-extrabold text-sm ltr-value">+20 100 000 0000</div>
          </div>
        </a>

        <a
          href="https://wa.me/201000000000"
          target="_blank"
          rel="noreferrer"
          className="medical-card p-4 flex items-center gap-3 hover:border-[#15803D]/40 transition"
        >
          <div className="w-11 h-11 rounded-xl bg-[#15803D]/10 text-[#15803D] flex items-center justify-center">
            <MessageCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-[#475569]">واتساب الدعم</div>
            <div className="font-extrabold text-sm">محادثة فورية</div>
          </div>
        </a>

        <a
          href="mailto:support@morshedak.app"
          className="medical-card p-4 flex items-center gap-3 hover:border-[#0D9488]/40 transition"
        >
          <div className="w-11 h-11 rounded-xl bg-[#0D9488]/10 text-[#0D9488] flex items-center justify-center">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-[#475569]">البريد الإلكتروني</div>
            <div className="font-extrabold text-sm ltr-value">support@morshedak.app</div>
          </div>
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* الأسئلة الشائعة Accordion FAQ */}
        <div className="lg:col-span-7 medical-card space-y-3">
          <h2 className="text-base font-extrabold text-[#0F172A]">الأسئلة الشائعة</h2>
          <div className="divide-y divide-slate-100">
            {SUPPORT_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="py-3">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full flex items-center justify-between gap-3 text-right font-extrabold text-sm text-[#0F172A]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#0F6CBD] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="text-xs sm:text-sm text-[#475569] mt-2 leading-relaxed">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* نموذج إرسال تذكرة دعم */}
        <form onSubmit={handleSubmitTicket} className="lg:col-span-5 medical-card space-y-4">
          <h2 className="text-base font-extrabold text-[#0F172A]">أرسل رسالة / تذكرة دعم</h2>

          {sent && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-[#15803D] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>تم استلام تذكرتك بنجاح! سيتواصل معك فريق الدعم قريباً.</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold mb-1">عنوان الاستفسار</label>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="مثال: تعديل موعد السحب المنزلي"
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">تفاصيل الرسالة</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="اشرح مشكلتك أو استفسارك بالتفصيل..."
              className="input-field"
            />
          </div>

          <button
            type="submit"
            disabled={sending}
            className="btn-gradient w-full flex items-center justify-center gap-2 text-sm"
          >
            <Send className="w-4 h-4" />
            <span>{sending ? 'جاري الإرسال...' : 'إرسال تذكرة الدعم'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
