import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Star, MapPin, Stethoscope, CheckCircle2 } from 'lucide-react';
import { collection, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { INITIAL_DOCTORS } from '../data/initialData.js';

export default function DoctorsPage() {
  const { user, profile, demoMode } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [doctors, setDoctors] = useState(INITIAL_DOCTORS);
  const [specFilter, setSpecFilter] = useState(searchParams.get('spec') || '');
  const [cityFilter, setCityFilter] = useState('');
  const [selectedSlots, setSelectedSlots] = useState({});
  const [bookingDocId, setBookingDocId] = useState(null);

  useEffect(() => {
    if (demoMode || !db) return;
    getDocs(collection(db, 'doctors'))
      .then((snap) => {
        if (!snap.empty) {
          setDoctors(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
      })
      .catch(() => {});
  }, [demoMode]);

  const cities = Array.from(new Set(doctors.map((d) => d.city).filter(Boolean)));
  const specs = Array.from(new Set(doctors.map((d) => d.spec).filter(Boolean)));

  const filtered = doctors.filter((docItem) => {
    const matchCity = !cityFilter || docItem.city === cityFilter;
    const matchSpec =
      !specFilter ||
      docItem.spec?.includes(specFilter) ||
      specFilter.includes(docItem.spec || '');
    return matchCity && matchSpec;
  });

  const handleBookDoctor = async (docItem) => {
    const chosenSlot = selectedSlots[docItem.id] || docItem.slots?.[0];
    if (!chosenSlot) return;
    setBookingDocId(docItem.id);
    try {
      const payload = {
        uid: user?.uid || 'demo-user',
        patientName: profile?.name || 'مستخدم مرشدك',
        type: 'doctor',
        providerId: docItem.id,
        providerName: docItem.name,
        serviceName: docItem.spec,
        price: docItem.fee,
        city: docItem.city,
        date: chosenSlot,
        time: chosenSlot,
        status: 'confirmed',
        createdAtISO: new Date().toISOString(),
      };

      if (demoMode || !db) {
        const list = JSON.parse(localStorage.getItem('morshedak_bookings') || '[]');
        localStorage.setItem('morshedak_bookings', JSON.stringify([{ id: `b_${Date.now()}`, ...payload }, ...list]));
      } else {
        await addDoc(collection(db, 'bookings'), { ...payload, createdAt: serverTimestamp() });
      }
      navigate('/appointments');
    } finally {
      setBookingDocId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F172A]">حجز الأطباء</h1>
        <p className="text-xs text-[#475569] mt-0.5">
          اختر التخصص والمحافظة والموعد المناسب لحجز كشفك فوراً
        </p>
      </div>

      {/* فلاتر التخصص والمحافظة */}
      <div className="medical-card p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold mb-1">التخصص الطبي</label>
          <select
            value={specFilter}
            onChange={(e) => setSpecFilter(e.target.value)}
            className="input-field"
          >
            <option value="">كل التخصصات</option>
            {specs.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">المحافظة / المدينة</label>
          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="input-field"
          >
            <option value="">كل المحافظات</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* قائمة الأطباء */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((docItem) => {
          const activeSlot = selectedSlots[docItem.id] || docItem.slots?.[0];
          return (
            <div key={docItem.id} className="medical-card flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#0F6CBD]/10 text-[#0F6CBD] flex items-center justify-center shrink-0">
                      <Stethoscope className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-base text-[#0F172A]">{docItem.name}</h3>
                      <div className="text-xs font-bold text-[#0D9488]">{docItem.spec}</div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#2563EB] bg-[#2563EB]/10 px-2.5 py-1 rounded-full">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {docItem.rating}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-[#475569] bg-slate-50 rounded-xl p-2.5">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#0F6CBD]" />
                    {docItem.city} {docItem.address ? `— ${docItem.address}` : ''}
                  </span>
                  <span className="font-extrabold text-[#0F172A] shrink-0">
                    الكشف: {docItem.fee} {docItem.currency || 'ج.م'}
                  </span>
                </div>

                {/* المواعيد المتاحة */}
                <div>
                  <div className="text-xs font-bold text-[#475569] mb-2">اختر الموعد المتاح:</div>
                  <div className="flex flex-wrap gap-2">
                    {(docItem.slots || []).map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() =>
                          setSelectedSlots((prev) => ({ ...prev, [docItem.id]: slot }))
                        }
                        className={`px-3 py-1.5 rounded-[10px] text-xs font-bold border transition ${
                          activeSlot === slot
                            ? 'bg-[#0D9488] text-white border-[#0D9488]'
                            : 'bg-white text-[#0D9488] border-[#0D9488]/40 hover:bg-[#0D9488]/5'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={bookingDocId === docItem.id}
                onClick={() => handleBookDoctor(docItem)}
                className="btn-gradient w-full flex items-center justify-center gap-2 text-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {bookingDocId === docItem.id ? 'جاري تأكيد الحجز...' : `تأكيد الحجز (${activeSlot})`}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
