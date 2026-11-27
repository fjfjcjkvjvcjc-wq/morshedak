import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  Printer,
  Stethoscope,
  AlertTriangle,
  Star,
  MapPin,
  FileText,
  CheckCircle2,
} from 'lucide-react';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import RangeBar from '../components/RangeBar.jsx';
import { INITIAL_DOCTORS } from '../data/initialData.js';
import { matchDoctorsBySpecialty, MEDICAL_DISCLAIMER_TEXT } from '../utils/medicalEngine.js';

export default function ResultPage() {
  const { id } = useParams();
  const location = useLocation();
  const { demoMode } = useAuth();

  const [analysis, setAnalysis] = useState(location.state?.analysis || null);
  const [doctors, setDoctors] = useState(INITIAL_DOCTORS);
  const [loading, setLoading] = useState(!location.state?.analysis);

  useEffect(() => {
    let active = true;
    async function load() {
      if (demoMode || !db) {
        if (!analysis) {
          const local = JSON.parse(localStorage.getItem('morshedak_analyses') || '[]');
          const found = local.find((a) => a.id === id) || local[0] || null;
          if (active) setAnalysis(found);
        }
        if (active) setLoading(false);
        return;
      }

      try {
        if (!analysis && id) {
          const snap = await getDoc(doc(db, 'analyses', id));
          if (snap.exists() && active) {
            setAnalysis({ id: snap.id, ...snap.data() });
          }
        }
        const docsSnap = await getDocs(collection(db, 'doctors'));
        if (!docsSnap.empty && active) {
          setDoctors(docsSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, demoMode, analysis]);

  if (loading) {
    return <div className="medical-card py-16 text-center text-sm text-[#475569]">جاري تحميل التقرير...</div>;
  }

  if (!analysis) {
    return (
      <div className="medical-card py-12 text-center space-y-3">
        <h2 className="text-lg font-extrabold">لم يتم العثور على التقرير</h2>
        <Link to="/upload" className="btn-gradient inline-block">
          رفع تحليل جديد
        </Link>
      </div>
    );
  }

  const dateText = analysis.createdAt?.toDate
    ? analysis.createdAt.toDate().toLocaleString('ar-EG')
    : analysis.createdAtISO
    ? new Date(analysis.createdAtISO).toLocaleString('ar-EG')
    : 'اليوم';

  const suggestedDoctors = matchDoctorsBySpecialty(doctors, analysis.recommendedSpecialty);

  return (
    <div className="space-y-6">
      {/* رأس التقرير وأزرار الطباعة والمتابعة */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">تقرير قراءة التحليل</h1>
          <p className="text-xs text-[#475569]">مراجعة تفصيلية للقيم مع التوصية بالتخصص الطبي المناسب</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-outline py-2.5 px-4 text-xs inline-flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            <span>تحميل التقرير الكامل (PDF)</span>
          </button>
          <Link
            to={`/doctors?spec=${encodeURIComponent(analysis.recommendedSpecialty || '')}`}
            className="btn-gradient py-2.5 px-4 text-xs inline-flex items-center gap-2"
          >
            <Stethoscope className="w-4 h-4" />
            <span>متابعة مع الطبيب</span>
          </Link>
        </div>
      </div>

      {/* بطاقة بيانات المريض */}
      <div
        className="rounded-[20px] p-5 sm:p-6 text-white shadow-card"
        style={{ background: 'linear-gradient(120deg, #0F6CBD, #0D9488)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs text-white/80">نوع الفحص</div>
              <h2 className="text-xl font-extrabold">{analysis.testTitle}</h2>
            </div>
          </div>
          <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-bold">
            {analysis.reviewStatus || 'تم المراجعة'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-white/20 text-xs">
          <div>
            <div className="text-white/75">اسم المريض</div>
            <div className="font-bold mt-0.5">{analysis.patientName || 'مستخدم مرشدك'}</div>
          </div>
          <div>
            <div className="text-white/75">رقم الملف</div>
            <div className="font-bold mt-0.5 ltr-value">{analysis.fileNumber || 'MR-2026'}</div>
          </div>
          <div>
            <div className="text-white/75">التصنيف</div>
            <div className="font-bold mt-0.5">{analysis.category || 'تحاليل عامة'}</div>
          </div>
          <div>
            <div className="text-white/75">التاريخ والوقت</div>
            <div className="font-bold mt-0.5">{dateText}</div>
          </div>
        </div>
      </div>

      {/* تقسيم متوازي على الديسكتوب: النتائج + التوصية بالدكتور */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* القيم التفصيلية + Range Bars */}
        <div className="lg:col-span-8 space-y-5">
          {analysis.summaryAr && (
            <div className="medical-card bg-[#0F6CBD]/5 border-[#0F6CBD]/20">
              <h3 className="text-sm font-extrabold text-[#0F6CBD] mb-1.5">القراءة المبدئية المبسطة</h3>
              <p className="text-sm text-[#0F172A] leading-relaxed">{analysis.summaryAr}</p>
            </div>
          )}

          {analysis.radiologyFindings?.length > 0 && (
            <div className="medical-card space-y-2.5">
              <h3 className="text-base font-extrabold text-[#0F172A]">أبرز ملاحظات تقرير الأشعة</h3>
              <ul className="space-y-2">
                {analysis.radiologyFindings.map((finding, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-[#0F172A]">
                    <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0 mt-1" />
                    <span>{finding}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {analysis.values?.length > 0 && (
            <div className="medical-card space-y-4">
              <h3 className="text-base font-extrabold text-[#0F172A]">تفاصيل القياسات والنطاقات المرجعية</h3>
              <div className="divide-y divide-slate-100">
                {analysis.values.map((item, idx) => (
                  <div key={item.key || idx} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div>
                        <div className="font-extrabold text-sm sm:text-base text-[#0F172A]">
                          {item.name}
                        </div>
                        <div className="text-xs text-[#475569] mt-0.5">
                          المعدل الطبيعي:{' '}
                          <span className="ltr-value font-bold">
                            {item.low} - {item.high} {item.unit}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`text-lg font-extrabold ltr-value ${
                            item.status === 'high'
                              ? 'text-[#DC2626]'
                              : item.status === 'low'
                              ? 'text-[#D97706]'
                              : 'text-[#15803D]'
                          }`}
                        >
                          {item.value} <span className="text-xs font-semibold">{item.unit}</span>
                        </span>
                        <StatusBadge status={item.status} />
                      </div>
                    </div>

                    <RangeBar value={item.value} low={item.low} high={item.high} unit={item.unit} />

                    {item.explanationAr && (
                      <p className="text-xs text-[#475569] bg-slate-50 rounded-xl p-2.5 mt-2.5 leading-relaxed">
                        {item.explanationAr}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* محرك التوصية بالدكتور المناسب */}
        <div className="lg:col-span-4 space-y-4">
          <div className="medical-card border-[#0D9488]/30 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#0D9488]/10 text-[#0D9488] flex items-center justify-center">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-[#475569]">التخصص الطبي المقترح</div>
                <div className="font-extrabold text-base text-[#0F6CBD]">
                  {analysis.recommendedSpecialty || 'طبيب باطنة'}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {suggestedDoctors.map((docItem) => (
                <div
                  key={docItem.id || docItem.name}
                  className="p-3.5 rounded-[14px] bg-slate-50 border border-slate-100 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-sm text-[#0F172A]">{docItem.name}</div>
                      <div className="text-xs text-[#475569]">{docItem.spec}</div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] bg-[#2563EB]/10 px-2 py-0.5 rounded-full">
                      <Star className="w-3 h-3 fill-current" />
                      {docItem.rating}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#475569]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {docItem.city}
                    </span>
                    <span className="font-extrabold text-[#0F172A]">
                      {docItem.fee} {docItem.currency || 'ج.م'}
                    </span>
                  </div>
                  <Link
                    to={`/doctors?doctor=${encodeURIComponent(docItem.name)}`}
                    className="btn-gradient w-full py-2 text-xs text-center block no-print"
                  >
                    احجز موعد الآن
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* إخلاء مسؤولية طبي ثابت وواضح */}
      <div className="rounded-[16px] bg-amber-50 border border-amber-300 p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm font-bold text-amber-950 leading-relaxed">
          {analysis.disclaimer || MEDICAL_DISCLAIMER_TEXT}
        </p>
      </div>
    </div>
  );
}
