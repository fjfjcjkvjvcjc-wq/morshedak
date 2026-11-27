import React, { useEffect, useState, useCallback } from 'react';
import { Database, Plus, Trash2, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  collection,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { seedFirestoreFromClient } from '../utils/seedFirestore.js';
import { HOME_VISIT_STAGES } from '../utils/medicalEngine.js';

export default function AdminPage() {
  const { demoMode } = useAuth();
  const [tab, setTab] = useState('visits'); // visits | ranges | doctors | labs | pharma | tickets
  const [statusMsg, setStatusMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const [visits, setVisits] = useState([]);
  const [ranges, setRanges] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [labs, setLabs] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [tickets, setTickets] = useState([]);

  // نماذج إضافة سريعة
  const [newDocForm, setNewDocForm] = useState({ name: '', spec: 'طبيب باطنة', city: 'سوهاج', fee: 200, rating: 4.8 });
  const [newRangeForm, setNewRangeForm] = useState({
    key: '',
    name: '',
    unit: 'mg/dL',
    low: 0,
    high: 100,
    lowDoctor: 'طبيب باطنة',
    highDoctor: 'طبيب باطنة',
  });
  const [newJobForm, setNewJobForm] = useState({
    title: '',
    company: '',
    city: 'القاهرة',
    deadline: '30 ديسمبر 2026',
    description: '',
  });

  const loadAll = useCallback(async () => {
    if (demoMode || !db) {
      setVisits(JSON.parse(localStorage.getItem('morshedak_home_visits') || '[]'));
      setTickets(JSON.parse(localStorage.getItem('morshedak_tickets') || '[]'));
      return;
    }
    setBusy(true);
    try {
      const [vS, rS, dS, lS, jS, tS] = await Promise.all([
        getDocs(collection(db, 'home_visits')),
        getDocs(collection(db, 'reference_ranges')),
        getDocs(collection(db, 'doctors')),
        getDocs(collection(db, 'labs')),
        getDocs(collection(db, 'pharma_jobs')),
        getDocs(collection(db, 'support_tickets')),
      ]);
      setVisits(vS.docs.map((d) => ({ id: d.id, ...d.data() })));
      setRanges(rS.docs.map((d) => ({ id: d.id, ...d.data() })));
      setDoctors(dS.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLabs(lS.docs.map((d) => ({ id: d.id, ...d.data() })));
      setJobs(jS.docs.map((d) => ({ id: d.id, ...d.data() })));
      setTickets(tS.docs.map((d) => ({ id: d.id, ...d.data() })));
    } finally {
      setBusy(false);
    }
  }, [demoMode]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSeed = async () => {
    setBusy(true);
    setStatusMsg('');
    try {
      const counts = await seedFirestoreFromClient();
      setStatusMsg(
        `تمت تهيئة Firestore بنجاح: ${counts.reference_ranges} نطاق مرجعي، ${counts.doctors} أطباء، ${counts.labs} معامل، ${counts.pharma_jobs} وظائف، ${counts.pharma_offers} عروض.`
      );
      await loadAll();
    } catch (err) {
      setStatusMsg(`خطأ: ${err.message}`);
    } finally {
      setBusy(false);
    }
  };

  const updateVisitStatus = async (visitId, newStatus) => {
    if (demoMode || !db) {
      const updated = visits.map((v) => (v.id === visitId ? { ...v, status: newStatus } : v));
      setVisits(updated);
      localStorage.setItem('morshedak_home_visits', JSON.stringify(updated));
      return;
    }
    await updateDoc(doc(db, 'home_visits', visitId), {
      status: newStatus,
      updatedAt: serverTimestamp(),
    });
    setVisits((prev) => prev.map((v) => (v.id === visitId ? { ...v, status: newStatus } : v)));
    setStatusMsg('تم تحديث حالة طلب السحب المنزلي لحظياً.');
  };

  const addDoctor = async (e) => {
    e.preventDefault();
    if (demoMode || !db) return;
    await addDoc(collection(db, 'doctors'), {
      ...newDocForm,
      fee: Number(newDocForm.fee),
      rating: Number(newDocForm.rating),
      currency: 'ج.م',
      slots: ['السبت 6:00 م', 'الإثنين 5:00 م', 'الأربعاء 7:00 م'],
      createdAt: serverTimestamp(),
    });
    setNewDocForm({ name: '', spec: 'طبيب باطنة', city: 'سوهاج', fee: 200, rating: 4.8 });
    setStatusMsg('تمت إضافة الطبيب بنجاح.');
    loadAll();
  };

  const addRange = async (e) => {
    e.preventDefault();
    if (demoMode || !db) return;
    await addDoc(collection(db, 'reference_ranges'), {
      ...newRangeForm,
      low: Number(newRangeForm.low),
      high: Number(newRangeForm.high),
      createdAt: serverTimestamp(),
    });
    setNewRangeForm({
      key: '',
      name: '',
      unit: 'mg/dL',
      low: 0,
      high: 100,
      lowDoctor: 'طبيب باطنة',
      highDoctor: 'طبيب باطنة',
    });
    setStatusMsg('تمت إضافة النطاق المرجعي بنجاح.');
    loadAll();
  };

  const addPharmaJob = async (e) => {
    e.preventDefault();
    if (demoMode || !db) return;
    await addDoc(collection(db, 'pharma_jobs'), {
      ...newJobForm,
      type: 'دوام كامل',
      createdAt: serverTimestamp(),
    });
    setNewJobForm({ title: '', company: '', city: 'القاهرة', deadline: '30 ديسمبر 2026', description: '' });
    setStatusMsg('تمت إضافة الفرصة الوظيفية بنجاح.');
    loadAll();
  };

  const removeDoc = async (colName, id) => {
    if (demoMode || !db) return;
    await deleteDoc(doc(db, colName, id));
    loadAll();
  };

  const tabs = [
    { id: 'visits', label: `طلبات السحب (${visits.length})` },
    { id: 'ranges', label: `النطاقات المرجعية (${ranges.length})` },
    { id: 'doctors', label: `الأطباء (${doctors.length})` },
    { id: 'labs', label: `المعامل (${labs.length})` },
    { id: 'pharma', label: `التسويق الدوائي (${jobs.length})` },
    { id: 'tickets', label: `تذاكر الدعم (${tickets.length})` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-11 h-11 rounded-2xl bg-[#0D9488]/10 text-[#0D9488] flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#0F172A]">لوحة تحكم الإدارة (Admin)</h1>
            <p className="text-xs text-[#475569]">إدارة النطاقات المرجعية، الأطباء، المعامل، وطلبات السحب المنزلي</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleSeed}
            className="btn-gradient py-2.5 px-4 text-xs inline-flex items-center gap-2"
          >
            <Database className="w-4 h-4" />
            <span>تهيئة البيانات الأولية (Seed)</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={loadAll}
            className="btn-outline py-2.5 px-3.5 text-xs inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" />
            <span>تحديث</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-[#15803D]">
          {statusMsg}
        </div>
      )}

      {/* التبويبات */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-full text-xs font-extrabold transition ${
              tab === t.id
                ? 'bg-[#0F6CBD] text-white'
                : 'bg-white border border-slate-200 text-[#475569] hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. إدارة طلبات السحب المنزلي */}
      {tab === 'visits' && (
        <div className="medical-card space-y-3">
          <h2 className="text-base font-extrabold">تحديث حالة طلبات السحب المنزلي (تتحدث لحظياً لدى المريض)</h2>
          {visits.length === 0 ? (
            <p className="text-xs text-[#475569]">لا توجد طلبات حالياً.</p>
          ) : (
            <div className="space-y-3">
              {visits.map((v) => (
                <div
                  key={v.id}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="text-xs space-y-1">
                    <div className="font-extrabold text-sm text-[#0F172A]">
                      {v.patientName} — {v.category} ({v.testType})
                    </div>
                    <div className="text-[#475569]">
                      {v.labName} | {v.date} • {v.time} | {v.address}
                    </div>
                  </div>
                  <select
                    value={v.status}
                    onChange={(e) => updateVisitStatus(v.id, e.target.value)}
                    className="input-field sm:w-64 text-xs font-bold"
                  >
                    {HOME_VISIT_STAGES.map((st) => (
                      <option key={st.key} value={st.key}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. النطاقات المرجعية */}
      {tab === 'ranges' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={addRange} className="lg:col-span-5 medical-card space-y-3">
            <h3 className="text-sm font-extrabold">إضافة نطاق مرجعي جديد</h3>
            <input
              required
              placeholder="المعرف (مثال: tsh)"
              value={newRangeForm.key}
              onChange={(e) => setNewRangeForm({ ...newRangeForm, key: e.target.value })}
              className="input-field"
            />
            <input
              required
              placeholder="اسم التحليل"
              value={newRangeForm.name}
              onChange={(e) => setNewRangeForm({ ...newRangeForm, name: e.target.value })}
              className="input-field"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                step="any"
                placeholder="الحد الأدنى"
                value={newRangeForm.low}
                onChange={(e) => setNewRangeForm({ ...newRangeForm, low: e.target.value })}
                className="input-field"
              />
              <input
                type="number"
                step="any"
                placeholder="الحد الأعلى"
                value={newRangeForm.high}
                onChange={(e) => setNewRangeForm({ ...newRangeForm, high: e.target.value })}
                className="input-field"
              />
              <input
                placeholder="الوحدة"
                value={newRangeForm.unit}
                onChange={(e) => setNewRangeForm({ ...newRangeForm, unit: e.target.value })}
                className="input-field"
              />
            </div>
            <button type="submit" className="btn-gradient w-full text-xs inline-flex items-center justify-center gap-1">
              <Plus className="w-4 h-4" />
              إضافة النطاق
            </button>
          </form>

          <div className="lg:col-span-7 medical-card space-y-2">
            <h3 className="text-sm font-extrabold">النطاقات المرجعية الحالية</h3>
            {ranges.map((r) => (
              <div key={r.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 text-xs">
                <div>
                  <span className="font-extrabold">{r.name}</span>{' '}
                  <span className="ltr-value text-[#0F6CBD] font-bold">
                    ({r.low} - {r.high} {r.unit})
                  </span>
                </div>
                <button onClick={() => removeDoc('reference_ranges', r.id)} className="text-[#DC2626] p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. الأطباء */}
      {tab === 'doctors' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={addDoctor} className="lg:col-span-5 medical-card space-y-3">
            <h3 className="text-sm font-extrabold">إضافة طبيب جديد</h3>
            <input
              required
              placeholder="اسم الطبيب"
              value={newDocForm.name}
              onChange={(e) => setNewDocForm({ ...newDocForm, name: e.target.value })}
              className="input-field"
            />
            <input
              required
              placeholder="التخصص"
              value={newDocForm.spec}
              onChange={(e) => setNewDocForm({ ...newDocForm, spec: e.target.value })}
              className="input-field"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="المحافظة"
                value={newDocForm.city}
                onChange={(e) => setNewDocForm({ ...newDocForm, city: e.target.value })}
                className="input-field"
              />
              <input
                type="number"
                required
                placeholder="سعر الكشف"
                value={newDocForm.fee}
                onChange={(e) => setNewDocForm({ ...newDocForm, fee: e.target.value })}
                className="input-field"
              />
            </div>
            <button type="submit" className="btn-gradient w-full text-xs">
              إضافة الطبيب
            </button>
          </form>

          <div className="lg:col-span-7 medical-card space-y-2">
            <h3 className="text-sm font-extrabold">قائمة الأطباء</h3>
            {doctors.map((d) => (
              <div key={d.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 text-xs">
                <div>
                  <span className="font-extrabold">{d.name}</span> — {d.spec} ({d.city}) • {d.fee} ج.م
                </div>
                <button onClick={() => removeDoc('doctors', d.id)} className="text-[#DC2626] p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. المعامل */}
      {tab === 'labs' && (
        <div className="medical-card space-y-2">
          <h3 className="text-sm font-extrabold">المعامل المسجلة ({labs.length})</h3>
          {labs.map((l) => (
            <div key={l.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 text-xs">
              <div>
                <div className="font-extrabold">{l.name}</div>
                <div className="text-[#475569]">
                  {l.city} • {l.workingHours} • التقييم: {l.rating}
                </div>
              </div>
              <button onClick={() => removeDoc('labs', l.id)} className="text-[#DC2626] p-1">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 5. التسويق الدوائي */}
      {tab === 'pharma' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={addPharmaJob} className="lg:col-span-5 medical-card space-y-3">
            <h3 className="text-sm font-extrabold">إضافة فرصة عمل دوائية</h3>
            <input
              required
              placeholder="المسمى الوظيفي"
              value={newJobForm.title}
              onChange={(e) => setNewJobForm({ ...newJobForm, title: e.target.value })}
              className="input-field"
            />
            <input
              required
              placeholder="اسم الشركة"
              value={newJobForm.company}
              onChange={(e) => setNewJobForm({ ...newJobForm, company: e.target.value })}
              className="input-field"
            />
            <input
              required
              placeholder="المدينة"
              value={newJobForm.city}
              onChange={(e) => setNewJobForm({ ...newJobForm, city: e.target.value })}
              className="input-field"
            />
            <textarea
              rows={2}
              placeholder="وصف مختصر"
              value={newJobForm.description}
              onChange={(e) => setNewJobForm({ ...newJobForm, description: e.target.value })}
              className="input-field"
            />
            <button type="submit" className="btn-gradient w-full text-xs">
              نشر الوظيفة
            </button>
          </form>

          <div className="lg:col-span-7 medical-card space-y-2">
            <h3 className="text-sm font-extrabold">الوظائف المنشورة</h3>
            {jobs.map((j) => (
              <div key={j.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 text-xs">
                <div>
                  <span className="font-extrabold">{j.title}</span> — {j.company} ({j.city})
                </div>
                <button onClick={() => removeDoc('pharma_jobs', j.id)} className="text-[#DC2626] p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. تذاكر الدعم */}
      {tab === 'tickets' && (
        <div className="medical-card space-y-3">
          <h3 className="text-sm font-extrabold">رسائل وتذاكر الدعم الفني</h3>
          {tickets.length === 0 ? (
            <p className="text-xs text-[#475569]">لا توجد تذاكر دعم حالياً.</p>
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="p-3.5 rounded-xl bg-slate-50 text-xs space-y-1">
                <div className="font-extrabold text-sm">{t.subject}</div>
                <div className="text-[#475569]">{t.message}</div>
                <div className="text-[11px] font-bold text-[#0F6CBD]">
                  المرسل: {t.userName} ({t.userPhone})
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
