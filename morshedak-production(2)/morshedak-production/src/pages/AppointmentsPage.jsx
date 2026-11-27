import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Truck, Stethoscope, FlaskConical, ArrowLeft } from 'lucide-react';
import { collection, query, where, orderBy, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { HOME_VISIT_STAGES } from '../utils/medicalEngine.js';

export default function AppointmentsPage() {
  const { user, demoMode } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [homeVisits, setHomeVisits] = useState([]);
  const [tab, setTab] = useState('bookings'); // bookings | home_visits
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (demoMode || !db || !user) {
        if (active) {
          setBookings(JSON.parse(localStorage.getItem('morshedak_bookings') || '[]'));
          setHomeVisits(JSON.parse(localStorage.getItem('morshedak_home_visits') || '[]'));
          setLoading(false);
        }
        return;
      }
      try {
        const [bSnap, hSnap] = await Promise.all([
          getDocs(
            query(
              collection(db, 'bookings'),
              where('uid', '==', user.uid),
              orderBy('createdAt', 'desc')
            )
          ),
          getDocs(
            query(
              collection(db, 'home_visits'),
              where('uid', '==', user.uid),
              orderBy('createdAt', 'desc')
            )
          ),
        ]);
        if (active) {
          setBookings(bSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
          setHomeVisits(hSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user, demoMode]);

  const cancelBooking = async (bookingId) => {
    if (demoMode || !db) {
      const updated = bookings.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled' } : b));
      setBookings(updated);
      localStorage.setItem('morshedak_bookings', JSON.stringify(updated));
      return;
    }
    await updateDoc(doc(db, 'bookings', bookingId), { status: 'cancelled' });
    setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled' } : b)));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">مواعيدي وطلباتي</h1>
          <p className="text-xs text-[#475569]">تابع جميع حجوزات الأطباء والمعامل وطلبات السحب المنزلي</p>
        </div>
        <div className="flex gap-2">
          <Link to="/doctors" className="btn-outline py-2 px-3.5 text-xs">
            حجز دكتور
          </Link>
          <Link to="/home-visit" className="btn-gradient py-2 px-3.5 text-xs">
            طلب سحب منزلي
          </Link>
        </div>
      </div>

      {/* التبويبات */}
      <div className="grid grid-cols-2 gap-2 p-1 bg-slate-200/70 rounded-[14px] max-w-md text-xs font-extrabold">
        <button
          type="button"
          onClick={() => setTab('bookings')}
          className={`py-2.5 rounded-[10px] transition ${
            tab === 'bookings' ? 'bg-white text-[#0F6CBD] shadow-sm' : 'text-[#475569]'
          }`}
        >
          حجوزات العيادات والمعامل ({bookings.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('home_visits')}
          className={`py-2.5 rounded-[10px] transition ${
            tab === 'home_visits' ? 'bg-white text-[#0F6CBD] shadow-sm' : 'text-[#475569]'
          }`}
        >
          طلبات السحب المنزلي ({homeVisits.length})
        </button>
      </div>

      {loading ? (
        <div className="medical-card py-12 text-center text-sm text-[#475569]">جاري تحميل المواعيد...</div>
      ) : tab === 'bookings' ? (
        bookings.length === 0 ? (
          <div className="medical-card py-12 text-center space-y-3">
            <CalendarCheck className="w-12 h-12 text-slate-300 mx-auto" />
            <div className="font-extrabold">لا توجد حجوزات حالياً</div>
            <Link to="/doctors" className="btn-gradient inline-block text-xs py-2.5 px-5">
              احجز موعدك الآن
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bookings.map((b) => (
              <div key={b.id} className="medical-card space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#0F6CBD]/10 text-[#0F6CBD] flex items-center justify-center">
                      {b.type === 'lab' ? (
                        <FlaskConical className="w-5 h-5" />
                      ) : (
                        <Stethoscope className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <div className="font-extrabold text-sm">{b.providerName}</div>
                      <div className="text-xs text-[#475569]">{b.serviceName}</div>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      b.status === 'cancelled'
                        ? 'bg-red-50 text-[#DC2626]'
                        : 'bg-[#15803D]/10 text-[#15803D]'
                    }`}
                  >
                    {b.status === 'cancelled' ? 'ملغي' : 'مؤكد'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#475569] pt-2 border-t border-slate-100">
                  <span>الموعد: {b.date}</span>
                  <span className="font-extrabold text-[#0F172A]">{b.price} ج.م</span>
                </div>
                {b.status !== 'cancelled' && (
                  <button
                    type="button"
                    onClick={() => cancelBooking(b.id)}
                    className="text-xs font-bold text-[#DC2626] hover:underline"
                  >
                    إلغاء الموعد
                  </button>
                )}
              </div>
            ))}
          </div>
        )
      ) : homeVisits.length === 0 ? (
        <div className="medical-card py-12 text-center space-y-3">
          <Truck className="w-12 h-12 text-slate-300 mx-auto" />
          <div className="font-extrabold">لا توجد طلبات سحب منزلي</div>
          <Link to="/home-visit" className="btn-gradient inline-block text-xs py-2.5 px-5">
            اطلب سحب منزلي الآن
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {homeVisits.map((hv) => {
            const stageObj = HOME_VISIT_STAGES.find((s) => s.key === hv.status) || HOME_VISIT_STAGES[0];
            return (
              <div key={hv.id} className="medical-card space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-sm">
                      {hv.category} — {hv.testType}
                    </div>
                    <div className="text-xs text-[#475569] mt-0.5">{hv.labName}</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#0D9488]/10 text-[#0D9488]">
                    {stageObj.label}
                  </span>
                </div>
                <div className="text-xs text-[#475569]">
                  {hv.date} • {hv.time} — {hv.address}
                </div>
                <Link
                  to={`/tracking/${hv.id}`}
                  state={{ visit: hv }}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F6CBD] hover:underline"
                >
                  <span>تتبع حالة الطلب لحظياً</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
