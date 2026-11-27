import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  MapPin,
  Calendar,
  Star,
  Headphones,
  GraduationCap,
  TrendingUp,
  Handshake,
  Lightbulb,
  X,
  CheckCircle2,
} from 'lucide-react';
import { collection, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { INITIAL_PHARMA_JOBS, INITIAL_PHARMA_OFFERS } from '../data/initialData.js';

const HUB_SECTIONS = [
  { title: 'دعم وتسويق', desc: 'حملات ترويجية وخطط انتشار', icon: Headphones },
  { title: 'موارد تدريبية', desc: 'أدلة علمية ومهارات إقناع', icon: GraduationCap },
  { title: 'تطوير المبيعات', desc: 'أدوات متابعة وتحقيق الأهداف', icon: TrendingUp },
  { title: 'شركاء النجاح', desc: 'شركات الأدوية والصيدليات', icon: Handshake },
];

export default function PharmaPage() {
  const { user, profile, demoMode } = useAuth();
  const [jobs, setJobs] = useState(INITIAL_PHARMA_JOBS);
  const [offers, setOffers] = useState(INITIAL_PHARMA_OFFERS);

  const [applyJob, setApplyJob] = useState(null);
  const [fullName, setFullName] = useState(profile?.name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [experience, setExperience] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [appliedSuccess, setAppliedSuccess] = useState('');

  useEffect(() => {
    if (demoMode || !db) return;
    Promise.all([getDocs(collection(db, 'pharma_jobs')), getDocs(collection(db, 'pharma_offers'))])
      .then(([jSnap, oSnap]) => {
        if (!jSnap.empty) setJobs(jSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        if (!oSnap.empty) setOffers(oSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      })
      .catch(() => {});
  }, [demoMode]);

  const handleApply = async (e) => {
    e.preventDefault();
    if (!applyJob) return;
    setSubmitting(true);
    try {
      const payload = {
        uid: user?.uid || 'demo-user',
        jobId: applyJob.id,
        jobTitle: applyJob.title,
        company: applyJob.company,
        applicantName: fullName.trim(),
        phone: phone.trim(),
        experience: experience.trim(),
        notes: notes.trim(),
        status: 'submitted',
        createdAtISO: new Date().toISOString(),
      };

      if (demoMode || !db) {
        const list = JSON.parse(localStorage.getItem('morshedak_pharma_apps') || '[]');
        localStorage.setItem('morshedak_pharma_apps', JSON.stringify([payload, ...list]));
      } else {
        await addDoc(collection(db, 'pharma_applications'), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setAppliedSuccess(`تم إرسال طلبك لوظيفة "${applyJob.title}" بنجاح!`);
      setApplyJob(null);
      setExperience('');
      setNotes('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* رأس قسم التسويق الدوائي */}
      <div className="medical-card bg-gradient-to-l from-[#0F6CBD]/10 to-white border-[#0F6CBD]/20 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F6CBD]">التسويق الدوائي</h1>
          <p className="text-sm font-bold text-[#0F172A] mt-0.5">تواصل.. اعرض.. حقق أهدافك</p>
        </div>
        <div className="w-14 h-14 rounded-2xl bg-[#0F6CBD]/10 text-[#0F6CBD] flex items-center justify-center shrink-0">
          <TrendingUp className="w-7 h-7" />
        </div>
      </div>

      {/* بانر رئيسي */}
      <div
        className="rounded-[20px] p-6 text-white shadow-card"
        style={{ background: 'linear-gradient(90deg, #0D9488, #0F6CBD)' }}
      >
        <h2 className="text-xl sm:text-2xl font-extrabold">معاً.. لقطاع دوائي أكثر صحة وازدهاراً</h2>
        <p className="text-xs sm:text-sm text-white/90 mt-1.5 max-w-2xl">
          منصة متكاملة تجمع شركات الأدوية والمكملات الغذائية مع مناديب الدعاية الطبية ومشرفي المبيعات.
        </p>
      </div>

      {appliedSuccess && (
        <div className="p-4 rounded-[14px] bg-emerald-50 border border-emerald-200 text-xs sm:text-sm font-bold text-[#15803D] flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{appliedSuccess}</span>
        </div>
      )}

      {/* الفرص المتاحة */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-[#0F6CBD]" />
          <h2 className="text-lg font-extrabold text-[#0F172A]">الفرص والوظائف المتاحة</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {jobs.map((job) => (
            <div key={job.id} className="medical-card flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-extrabold text-base text-[#0F172A]">{job.title}</h3>
                  <span className="text-[11px] font-bold bg-[#0D9488]/10 text-[#0D9488] px-2.5 py-0.5 rounded-full shrink-0">
                    {job.type || 'دوام كامل'}
                  </span>
                </div>
                <div className="text-xs font-bold text-[#0F6CBD]">{job.company}</div>
                <p className="text-xs text-[#475569] leading-relaxed">{job.description}</p>
                <div className="flex flex-wrap gap-3 text-xs text-[#475569] pt-1">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#0F6CBD]" />
                    {job.city}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#0D9488]" />
                    آخر موعد: {job.deadline}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setApplyJob(job);
                  setFullName(profile?.name || '');
                  setPhone(profile?.phone || '');
                }}
                className="btn-gradient w-full py-2.5 text-xs"
              >
                تقديم الآن
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* أحدث العروض والمنتجات */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Star className="w-5 h-5 text-[#0F6CBD]" />
          <h2 className="text-lg font-extrabold text-[#0F172A]">أحدث العروض والمنتجات الدوائية</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {offers.map((offer) => (
            <div key={offer.id} className="medical-card space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold text-base text-[#0F6CBD] ltr-value">{offer.name}</h3>
                <span className="text-[11px] font-extrabold bg-[#2563EB]/10 text-[#2563EB] px-2.5 py-0.5 rounded-full">
                  {offer.tag || 'جديد'}
                </span>
              </div>
              <p className="text-xs text-[#475569] leading-relaxed">{offer.desc}</p>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="font-bold text-[#0F172A]">{offer.company}</span>
                {offer.discount && (
                  <span className="font-extrabold text-[#15803D]">{offer.discount}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* الأقسام الأربعة */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {HUB_SECTIONS.map((sec) => {
          const Icon = sec.icon;
          return (
            <div key={sec.title} className="medical-card p-4 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-[#0F6CBD]/10 text-[#0F6CBD] flex items-center justify-center mx-auto">
                <Icon className="w-6 h-6" />
              </div>
              <div className="font-extrabold text-sm text-[#0F172A]">{sec.title}</div>
              <div className="text-[11px] text-[#475569]">{sec.desc}</div>
            </div>
          );
        })}
      </div>

      {/* بطاقة نصيحة مهنية */}
      <div className="rounded-[18px] bg-[#0F6CBD]/10 border border-[#0F6CBD]/20 p-4 flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-xl bg-white text-[#0F6CBD] flex items-center justify-center shrink-0 shadow-sm">
          <Lightbulb className="w-6 h-6" />
        </div>
        <div>
          <div className="font-extrabold text-sm text-[#0F6CBD]">نصيحة مهنية</div>
          <p className="text-xs sm:text-sm text-[#0F172A]">
            تابع أحدث المنتجات والفرص الدوائية باستمرار لتعزيز حضورك وزيادة فرصك في سوق الأدوية.
          </p>
        </div>
      </div>

      {/* نافذة التقديم على الوظيفة */}
      {applyJob && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[20px] max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#0F172A]">
                التقديم على: {applyJob.title}
              </h3>
              <button
                type="button"
                onClick={() => setApplyJob(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleApply} className="space-y-3">
              <div>
                <label className="block text-xs font-bold mb-1">الاسم الكامل</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">رقم الهاتف</label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="input-field ltr-value text-right"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">سنوات الخبرة / المؤهل العلمي</label>
                <input
                  required
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  placeholder="مثال: صيدلي - خبرة سنتين في الدعاية الطبية"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">نبذة مختصرة (اختياري)</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="input-field"
                />
              </div>
              <button type="submit" disabled={submitting} className="btn-gradient w-full">
                {submitting ? 'جاري الإرسال...' : 'إرسال طلب التقديم'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
