import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Star, MapPin, Clock, CheckCircle2, X } from 'lucide-react';
import { collection, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { INITIAL_LABS } from '../data/initialData.js';

const LAB_FILTERS = ['كل المعامل', 'تحاليل عامة', 'تحاليل متخصصة', 'الأقرب إليك'];

export default function LabsPage() {
  const { user, profile, demoMode } = useAuth();
  const navigate = useNavigate();

  const [labs, setLabs] = useState(INITIAL_LABS);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('كل المعامل');

  // مودال حجز المعمل
  const [selectedLab, setSelectedLab] = useState(null);
  const [selectedPackage, setSelectedPackage] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [bookingTime, setBookingTime] = useState('09:00 ص');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (demoMode || !db) return;
    getDocs(collection(db, 'labs'))
      .then((snap) => {
        if (!snap.empty) {
          setLabs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
      })
      .catch(() => {});
  }, [demoMode]);

  const filteredLabs = labs
    .filter((lab) => {
      const matchSearch =
        !search.trim() ||
        lab.name.includes(search) ||
        lab.city?.includes(search) ||
        lab.packages?.some((p) => p.name.includes(search));
      const matchFilter =
        filter === 'كل المعامل' ||
        filter === 'الأقرب إليك' ||
        lab.category === filter;
      return matchSearch && matchFilter;
    })
    .sort((a, b) => (filter === 'الأقرب إليك' ? (a.distanceKm || 99) - (b.distanceKm || 99) : 0));

  const openBooking = (lab) => {
    setSelectedLab(lab);
    setSelectedPackage(lab.packages?.[0]?.name || 'تحليل معملي');
    setBookingDate(new Date().toISOString().split('T')[0]);
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!selectedLab) return;
    setSaving(true);
    try {
      const pkgObj = selectedLab.packages?.find((p) => p.name === selectedPackage);
      const payload = {
        uid: user?.uid || 'demo-user',
        patientName: profile?.name || 'مستخدم مرشدك',
        type: 'lab',
        providerId: selectedLab.id,
        providerName: selectedLab.name,
        serviceName: selectedPackage,
        price: pkgObj?.price || 0,
        city: selectedLab.city || '',
        date: bookingDate,
        time: bookingTime,
        status: 'confirmed',
        createdAtISO: new Date().toISOString(),
      };

      if (demoMode || !db) {
        const list = JSON.parse(localStorage.getItem('morshedak_bookings') || '[]');
        localStorage.setItem('morshedak_bookings', JSON.stringify([{ id: `b_${Date.now()}`, ...payload }, ...list]));
      } else {
        await addDoc(collection(db, 'bookings'), { ...payload, createdAt: serverTimestamp() });
      }
      setSelectedLab(null);
      navigate('/appointments');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F172A]">البحث عن المعامل الطبية</h1>
        <p className="text-xs text-[#475569] mt-0.5">قارن التقييمات، المسافة، وأسعار الباقات واحجز موعدك مباشرة</p>
      </div>

      {/* البحث والفلاتر */}
      <div className="medical-card p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم المعمل، المدينة، أو نوع التحليل..."
            className="input-field pr-10"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {LAB_FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                filter === f
                  ? 'bg-[#0F6CBD] text-white'
                  : 'bg-slate-100 text-[#475569] hover:bg-slate-200'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* شبكة كروت المعامل */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredLabs.map((lab) => (
          <div key={lab.id} className="medical-card flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-base text-[#0F172A]">{lab.name}</h3>
                  <div className="flex items-center gap-2 text-xs text-[#475569] mt-1">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#0F6CBD]" />
                      {lab.city} • {lab.distanceKm} كم
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#0D9488]" />
                      {lab.workingHours}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#2563EB] bg-[#2563EB]/10 px-2.5 py-1 rounded-full">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {lab.rating} ({lab.reviewsCount})
                  </span>
                  {lab.isOpen && (
                    <span className="text-[11px] font-bold text-[#15803D] bg-[#15803D]/10 px-2 py-0.5 rounded-full">
                      مفتوح الآن
                    </span>
                  )}
                </div>
              </div>

              {/* شارات المميزات */}
              <div className="flex flex-wrap gap-1.5">
                {(lab.badges || []).map((badge) => (
                  <span
                    key={badge}
                    className="text-[11px] font-bold bg-[#0F6CBD]/10 text-[#0F6CBD] px-2.5 py-1 rounded-full"
                  >
                    {badge}
                  </span>
                ))}
              </div>

              {/* أسعار الباقات */}
              <div className="bg-slate-50 rounded-xl p-3 space-y-1.5">
                <div className="text-xs font-extrabold text-[#475569]">أبرز الباقات والأسعار:</div>
                {(lab.packages || []).map((pkg) => (
                  <div key={pkg.name} className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0F172A]">{pkg.name}</span>
                    <span className="font-extrabold text-[#0D9488]">{pkg.price} ج.م</span>
                  </div>
                ))}
              </div>
            </div>

            <button type="button" onClick={() => openBooking(lab)} className="btn-gradient w-full text-sm">
              احجز موعد
            </button>
          </div>
        ))}
      </div>

      {/* نافذة تأكيد حجز المعمل */}
      {selectedLab && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[20px] max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#0F172A]">حجز موعد في {selectedLab.name}</h3>
              <button
                type="button"
                onClick={() => setSelectedLab(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmBooking} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold mb-1">اختر التحليل أو الباقة</label>
                <select
                  value={selectedPackage}
                  onChange={(e) => setSelectedPackage(e.target.value)}
                  className="input-field"
                >
                  {(selectedLab.packages || []).map((pkg) => (
                    <option key={pkg.name} value={pkg.name}>
                      {pkg.name} — {pkg.price} ج.م
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">التاريخ</label>
                  <input
                    type="date"
                    required
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">الوقت المفضل</label>
                  <select
                    value={bookingTime}
                    onChange={(e) => setBookingTime(e.target.value)}
                    className="input-field"
                  >
                    <option value="08:30 ص">08:30 ص</option>
                    <option value="10:00 ص">10:00 ص</option>
                    <option value="12:00 م">12:00 م</option>
                    <option value="05:00 م">05:00 م</option>
                    <option value="08:00 م">08:00 م</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="btn-gradient w-full flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{saving ? 'جاري التأكيد...' : 'تأكيد الحجز'}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
