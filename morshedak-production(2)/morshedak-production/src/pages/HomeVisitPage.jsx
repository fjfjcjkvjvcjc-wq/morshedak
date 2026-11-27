import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Truck, Users, HeartPulse, MapPin, Calendar, Clock } from 'lucide-react';
import { collection, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { AVAILABLE_TESTS, INITIAL_LABS } from '../data/initialData.js';

export default function HomeVisitPage() {
  const { user, profile, demoMode } = useAuth();
  const navigate = useNavigate();

  const [labs, setLabs] = useState(INITIAL_LABS);
  const [category, setCategory] = useState('كبار السن');
  const [testType, setTestType] = useState(AVAILABLE_TESTS[0]);
  const [labName, setLabName] = useState(INITIAL_LABS[0].name);
  const [address, setAddress] = useState(profile?.addresses?.[0] || '');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState('09:00 ص');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (demoMode || !db) return;
    getDocs(collection(db, 'labs'))
      .then((snap) => {
        if (!snap.empty) {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          setLabs(list);
          setLabName(list[0].name);
        }
      })
      .catch(() => {});
  }, [demoMode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        uid: user?.uid || 'demo-user',
        patientName: profile?.name || 'مستخدم مرشدك',
        phone: profile?.phone || '',
        category,
        testType,
        labName,
        address: address.trim(),
        date,
        time,
        notes: notes.trim(),
        status: 'received', // received -> preparing -> on_the_way -> completed
        createdAtISO: new Date().toISOString(),
      };

      if (demoMode || !db) {
        const localId = `hv_${Date.now()}`;
        const list = JSON.parse(localStorage.getItem('morshedak_home_visits') || '[]');
        localStorage.setItem('morshedak_home_visits', JSON.stringify([{ id: localId, ...payload }, ...list]));
        navigate(`/tracking/${localId}`, { state: { visit: { id: localId, ...payload } } });
        return;
      }

      const refDoc = await addDoc(collection(db, 'home_visits'), {
        ...payload,
        createdAt: serverTimestamp(),
      });
      navigate(`/tracking/${refDoc.id}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div
        className="rounded-[20px] p-6 text-white flex items-center justify-between gap-4 shadow-card"
        style={{ background: 'linear-gradient(90deg, #0D9488, #0F6CBD)' }}
      >
        <div>
          <h1 className="text-2xl font-extrabold">طلب السحب المنزلي</h1>
          <p className="text-xs sm:text-sm text-white/90 mt-1">
            خدمة سحب عينات التحاليل من المنزل لكبار السن والمرضى بأيدي فريق طبي متخصص مع تتبع لحظي للطلب.
          </p>
        </div>
        <Truck className="w-12 h-12 shrink-0 opacity-90 hidden sm:block" />
      </div>

      <form onSubmit={handleSubmit} className="medical-card space-y-5">
        {/* اختيار الفئة */}
        <div>
          <label className="block text-xs font-extrabold text-[#0F172A] mb-2">فئة الطلب</label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'كبار السن', desc: 'رعاية خاصة وسحب لطيف', icon: Users },
              { id: 'المرضى', desc: 'زيارة سريعة في الموعد', icon: HeartPulse },
            ].map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCategory(opt.id)}
                  className={`p-3.5 rounded-[14px] border text-right flex items-center gap-3 transition ${
                    category === opt.id
                      ? 'border-[#0F6CBD] bg-[#0F6CBD]/5 ring-2 ring-[#0F6CBD]/15'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <Icon className="w-6 h-6 text-[#0F6CBD] shrink-0" />
                  <div>
                    <div className="font-extrabold text-sm">{opt.id}</div>
                    <div className="text-[11px] text-[#475569]">{opt.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold mb-1.5">نوع التحليل المطلوب</label>
            <select value={testType} onChange={(e) => setTestType(e.target.value)} className="input-field">
              {AVAILABLE_TESTS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">المعمل المفضل</label>
            <select value={labName} onChange={(e) => setLabName(e.target.value)} className="input-field">
              {labs.map((l) => (
                <option key={l.id} value={l.name}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1.5">العنوان بالتفصيل</label>
          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
            <input
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="المدينة، الشارع، رقم العمارة، الدور وعلامة مميزة..."
              className="input-field pr-10"
            />
          </div>
          {profile?.addresses?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {profile.addresses.map((addr, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAddress(addr)}
                  className="text-[11px] font-bold bg-slate-100 hover:bg-[#0F6CBD]/10 hover:text-[#0F6CBD] px-2.5 py-1 rounded-full transition"
                >
                  {addr}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold mb-1.5">التاريخ المفضل</label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-field pr-10"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5">الوقت المفضل</label>
            <div className="relative">
              <Clock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
              <select value={time} onChange={(e) => setTime(e.target.value)} className="input-field pr-10">
                <option value="07:30 ص (للتحاليل الصائمة)">07:30 ص (للتحاليل الصائمة)</option>
                <option value="09:00 ص">09:00 ص</option>
                <option value="11:00 ص">11:00 ص</option>
                <option value="02:00 م">02:00 م</option>
                <option value="06:00 م">06:00 م</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1.5">ملاحظات إضافية (اختياري)</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="مثل: المريض صائم، أو يوجد رقم هاتف بديل للتواصل..."
            className="input-field"
          />
        </div>

        <button type="submit" disabled={saving} className="btn-gradient w-full">
          {saving ? 'جاري تسجيل الطلب...' : 'تأكيد طلب السحب المنزلي والمتابعة اللحظية'}
        </button>
      </form>
    </div>
  );
}
