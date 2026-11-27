import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, MapPin, Headphones, FileText, Truck } from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { HOME_VISIT_STAGES } from '../utils/medicalEngine.js';

export default function TrackingPage() {
  const { id } = useParams();
  const location = useLocation();
  const { demoMode } = useAuth();

  const [visit, setVisit] = useState(location.state?.visit || null);
  const [showDetails, setShowDetails] = useState(true);
  const [loading, setLoading] = useState(!location.state?.visit);

  useEffect(() => {
    if (demoMode || !db || !id) {
      if (!visit) {
        const list = JSON.parse(localStorage.getItem('morshedak_home_visits') || '[]');
        setVisit(list.find((v) => v.id === id) || list[0] || null);
      }
      setLoading(false);
      return;
    }

    // استماع لحظي (Real-time onSnapshot) لحالة طلب السحب المنزلي من Firestore
    const unsub = onSnapshot(
      doc(db, 'home_visits', id),
      (snap) => {
        if (snap.exists()) {
          setVisit({ id: snap.id, ...snap.data() });
        }
        setLoading(false);
      },
      () => setLoading(false)
    );

    return () => unsub();
  }, [id, demoMode, visit]);

  if (loading) {
    return <div className="medical-card py-14 text-center text-sm text-[#475569]">جاري الاتصال ببيانات الطلب...</div>;
  }

  if (!visit) {
    return (
      <div className="medical-card py-12 text-center space-y-3">
        <h2 className="text-lg font-extrabold">لم يتم العثور على الطلب</h2>
        <Link to="/home-visit" className="btn-gradient inline-block text-sm">
          إنشاء طلب سحب منزلي جديد
        </Link>
      </div>
    );
  }

  const currentStageIndex = Math.max(
    0,
    HOME_VISIT_STAGES.findIndex((s) => s.key === visit.status)
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="medical-card text-center space-y-2 border-[#15803D]/25 bg-emerald-50/40">
        <div className="w-14 h-14 rounded-full bg-[#15803D]/10 text-[#15803D] flex items-center justify-center mx-auto">
          <Truck className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-extrabold text-[#0F172A]">متابعة طلب السحب المنزلي لحظياً</h1>
        <p className="text-xs text-[#475569]">
          رقم الطلب: <span className="ltr-value font-bold text-[#0F6CBD]">{visit.id}</span> — يتم تحديث
          الحالة تلقائياً فور تحرك الفريق الطبي.
        </p>
      </div>

      {/* شريط المراحل التفاعلي (4 مراحل) */}
      <div className="medical-card space-y-5">
        <h2 className="text-base font-extrabold text-[#0F172A]">حالة الطلب الحالية</h2>
        <div className="space-y-4">
          {HOME_VISIT_STAGES.map((stage, idx) => {
            const isCompleted = idx <= currentStageIndex;
            const isCurrent = idx === currentStageIndex;
            return (
              <div key={stage.key} className="flex items-start gap-3.5">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center font-extrabold text-sm transition ${
                      isCompleted
                        ? 'bg-[#15803D] text-white shadow'
                        : 'bg-slate-100 text-slate-400 border border-slate-200'
                    } ${isCurrent ? 'ring-4 ring-[#15803D]/20' : ''}`}
                  >
                    {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : idx + 1}
                  </div>
                  {idx < HOME_VISIT_STAGES.length - 1 && (
                    <div
                      className={`w-0.5 h-8 mt-1 ${
                        idx < currentStageIndex ? 'bg-[#15803D]' : 'bg-slate-200'
                      }`}
                    />
                  )}
                </div>
                <div className="pt-1">
                  <div
                    className={`font-extrabold text-sm ${
                      isCompleted ? 'text-[#0F172A]' : 'text-slate-400'
                    }`}
                  >
                    {stage.label}
                  </div>
                  <div className="text-xs text-[#475569] mt-0.5">{stage.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* تفاصيل الطلب */}
      {showDetails && (
        <div className="medical-card space-y-3">
          <h3 className="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#0F6CBD]" />
            <span>تفاصيل الطلب</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50">
              <div className="text-[#475569]">فئة الطلب ونوع التحليل</div>
              <div className="font-extrabold text-[#0F172A] mt-0.5">
                {visit.category} — {visit.testType}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50">
              <div className="text-[#475569]">المعمل</div>
              <div className="font-extrabold text-[#0F172A] mt-0.5">{visit.labName}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50">
              <div className="text-[#475569] flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                التاريخ والوقت
              </div>
              <div className="font-extrabold text-[#0F172A] mt-0.5">
                {visit.date} • {visit.time}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50">
              <div className="text-[#475569] flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                العنوان
              </div>
              <div className="font-extrabold text-[#0F172A] mt-0.5">{visit.address}</div>
            </div>
          </div>
          {visit.notes && (
            <div className="p-3 rounded-xl bg-amber-50 text-xs text-amber-900">
              <strong>ملاحظات:</strong> {visit.notes}
            </div>
          )}
        </div>
      )}

      {/* أزرار الإجراءات */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Link
          to="/support"
          className="btn-gradient flex-1 flex items-center justify-center gap-2 text-sm"
        >
          <Headphones className="w-4 h-4" />
          <span>التواصل مع الدعم الفني</span>
        </Link>
        <button
          type="button"
          onClick={() => setShowDetails((v) => !v)}
          className="btn-outline flex-1 text-sm"
        >
          {showDetails ? 'إخفاء تفاصيل الطلب' : 'عرض تفاصيل الطلب'}
        </button>
      </div>
    </div>
  );
}
