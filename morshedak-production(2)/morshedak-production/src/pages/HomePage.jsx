import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileUp,
  FlaskConical,
  Truck,
  Stethoscope,
  BriefcaseMedical,
  ArrowLeft,
  History,
  Sparkles,
} from 'lucide-react';
import { collection, query, where, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '../firebase.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const SAMPLE_LATEST_ANALYSIS = {
  id: 'sample-cbc',
  testTitle: 'CBC - صورة دم كاملة',
  dateLabel: 'نموذج توضيحي',
  values: [
    { key: 'wbc', name: 'WBC', value: 7.8, unit: 'x10³/µL', status: 'normal' },
    { key: 'rbc', name: 'RBC', value: 6.1, unit: 'x10⁶/µL', status: 'high' },
    { key: 'hb', name: 'HGB', value: 11.4, unit: 'g/dL', status: 'low' },
  ],
  isSample: true,
};

export default function HomePage() {
  const { user, demoMode } = useAuth();
  const [latestAnalysis, setLatestAnalysis] = useState(null);
  const [loadingLatest, setLoadingLatest] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadLatest() {
      if (demoMode || !db || !user) {
        if (active) {
          setLatestAnalysis(SAMPLE_LATEST_ANALYSIS);
          setLoadingLatest(false);
        }
        return;
      }
      try {
        const q = query(
          collection(db, 'analyses'),
          where('uid', '==', user.uid),
          orderBy('createdAt', 'desc'),
          limit(1)
        );
        const snap = await getDocs(q);
        if (!active) return;
        if (!snap.empty) {
          const docSnap = snap.docs[0];
          const data = docSnap.data();
          setLatestAnalysis({
            id: docSnap.id,
            ...data,
            dateLabel: data.createdAt?.toDate
              ? data.createdAt.toDate().toLocaleDateString('ar-EG')
              : 'حديثاً',
          });
        } else {
          setLatestAnalysis(SAMPLE_LATEST_ANALYSIS);
        }
      } catch {
        if (active) setLatestAnalysis(SAMPLE_LATEST_ANALYSIS);
      } finally {
        if (active) setLoadingLatest(false);
      }
    }
    loadLatest();
    return () => {
      active = false;
    };
  }, [user, demoMode]);

  const quickActions = [
    {
      to: '/labs',
      title: 'حجز معمل',
      desc: 'قارن الأسعار والتقييمات',
      icon: FlaskConical,
      color: 'bg-[#0D9488]/10 text-[#0D9488]',
    },
    {
      to: '/home-visit',
      title: 'سحب منزلي',
      desc: 'لكبار السن والمرضى',
      icon: Truck,
      color: 'bg-[#0F6CBD]/10 text-[#0F6CBD]',
    },
    {
      to: '/doctors',
      title: 'احجز دكتور',
      desc: 'أفضل التخصصات حولك',
      icon: Stethoscope,
      color: 'bg-[#2563EB]/10 text-[#2563EB]',
    },
    {
      to: '/pharma',
      title: 'التسويق الدوائي',
      desc: 'فرص وعروض الشركات',
      icon: BriefcaseMedical,
      color: 'bg-teal-50 text-[#0D9488]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* شبكة Dashboard متوازية على التابلت والديسكتوب */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* العمود الأيمن: الإجراءات السريعة */}
        <div className="lg:col-span-7 space-y-4">
          {/* البطاقة الرئيسية البارزة: رفع التحليل / الأشعة */}
          <Link
            to="/upload"
            className="block medical-card border-[#0F6CBD]/20 hover:border-[#0F6CBD] transition group relative overflow-hidden"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D9488] bg-[#0D9488]/10 px-3 py-1 rounded-full">
                  <Sparkles className="w-3.5 h-3.5" />
                  قراءة ذكية فورية بالذكاء الاصطناعي
                </span>
                <h2 className="text-xl font-extrabold text-[#0F172A] group-hover:text-[#0F6CBD] transition">
                  رفع التحليل / الأشعة
                </h2>
                <p className="text-xs sm:text-sm text-[#475569]">
                  ارفع صورة التحليل أو ملف PDF واحصل على قراءة مبدئية مبسطة وتوصية بالطبيب المناسب
                </p>
              </div>
              <div className="w-16 h-16 rounded-2xl bg-[#0F6CBD]/10 text-[#0F6CBD] flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                <FileUp className="w-8 h-8" />
              </div>
            </div>
          </Link>

          {/* بطاقات الإجراءات السريعة */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3.5">
            {quickActions.map((act) => {
              const Icon = act.icon;
              return (
                <Link
                  key={act.to}
                  to={act.to}
                  className="medical-card p-4 flex flex-col items-start gap-3 hover:border-[#0F6CBD]/40 transition group"
                >
                  <div className={`w-12 h-12 rounded-[14px] flex items-center justify-center ${act.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="font-extrabold text-sm sm:text-base text-[#0F172A] group-hover:text-[#0F6CBD] transition">
                      {act.title}
                    </div>
                    <div className="text-xs text-[#475569] mt-0.5">{act.desc}</div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* العمود الأيسر: أحدث التحاليل */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#0F172A]">أحدث التحاليل</h2>
            <Link
              to="/history"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0F6CBD] hover:underline"
            >
              <History className="w-4 h-4" />
              <span>سجل التحاليل</span>
            </Link>
          </div>

          <div className="medical-card">
            {loadingLatest ? (
              <div className="py-10 text-center text-sm text-[#475569]">جاري تحميل أحدث تحليل...</div>
            ) : (
              <>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="font-extrabold text-base text-[#0F172A]">
                      {latestAnalysis.testTitle}
                    </h3>
                    <span className="text-xs text-[#475569]">{latestAnalysis.dateLabel}</span>
                  </div>
                  {!latestAnalysis.isSample ? (
                    <Link
                      to={`/analysis/${latestAnalysis.id}`}
                      className="text-xs font-bold text-[#0F6CBD] bg-[#0F6CBD]/10 px-3 py-1.5 rounded-full hover:bg-[#0F6CBD]/20 transition"
                    >
                      عرض التقرير
                    </Link>
                  ) : (
                    <span className="text-[11px] font-bold text-[#D97706] bg-amber-50 px-2.5 py-1 rounded-full">
                      مثال عرض
                    </span>
                  )}
                </div>

                <div className="divide-y divide-slate-100 mt-1">
                  {(latestAnalysis.values || []).slice(0, 4).map((item, idx) => (
                    <div key={item.key || idx} className="py-3 flex items-center justify-between gap-3">
                      <span className="font-bold text-sm text-[#0F172A]">{item.name}</span>
                      <div className="flex items-center gap-3">
                        <span
                          className={`font-extrabold text-sm ltr-value ${
                            item.status === 'high'
                              ? 'text-[#DC2626]'
                              : item.status === 'low'
                              ? 'text-[#D97706]'
                              : 'text-[#15803D]'
                          }`}
                        >
                          {item.value} {item.unit}
                        </span>
                        <StatusBadge status={item.status} compact />
                      </div>
                    </div>
                  ))}
                </div>

                {latestAnalysis.isSample && (
                  <Link to="/upload" className="btn-gradient w-full mt-4 text-center block text-sm">
                    ارفع أول تحليل لك الآن
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* بانر تعريفي لقسم فرص التسويق الدوائي */}
      <div
        className="rounded-[20px] p-6 sm:p-7 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-card"
        style={{ background: 'linear-gradient(90deg, #0D9488, #0F6CBD)' }}
      >
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 bg-white/15 px-3 py-1 rounded-full text-xs font-bold">
            <BriefcaseMedical className="w-3.5 h-3.5" />
            <span>Pharma Hub — التسويق الدوائي</span>
          </div>
          <h3 className="text-xl font-extrabold">معاً.. لقطاع دوائي أكثر صحة وازدهاراً</h3>
          <p className="text-sm text-white/90 max-w-2xl">
            استكشف أحدث فرص العمل لمناديب ومشرفي المبيعات، عروض المنتجات والمكملات الدوائية،
            والموارد التدريبية لتطوير مسارك المهني.
          </p>
        </div>
        <Link
          to="/pharma"
          className="bg-white text-[#0F6CBD] font-extrabold text-sm px-5 py-3 rounded-[14px] inline-flex items-center gap-2 shrink-0 hover:bg-slate-50 transition"
        >
          <span>استكشف الفرص</span>
          <ArrowLeft className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
