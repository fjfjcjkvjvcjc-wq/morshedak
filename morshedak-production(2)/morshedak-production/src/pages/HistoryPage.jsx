import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, FileText, Eye, FileUp, Calendar } from 'lucide-react';
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import { db } from '../firebase.js';
import { useAuth } from '../context/AuthContext.jsx';

const CATEGORIES = ['الكل', 'تحاليل عامة', 'تحاليل متخصصة', 'أشعات'];

export default function HistoryPage() {
  const { user, demoMode } = useAuth();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('الكل');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (demoMode || !db || !user) {
        const local = JSON.parse(localStorage.getItem('morshedak_analyses') || '[]');
        if (active) {
          setItems(local);
          setLoading(false);
        }
        return;
      }
      try {
        const q = query(
          collection(db, 'analyses'),
          where('uid', '==', user.uid),
          orderBy('createdAt', 'desc')
        );
        const snap = await getDocs(q);
        if (active) {
          setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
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

  const filtered = items.filter((item) => {
    const matchCat = selectedCat === 'الكل' || item.category === selectedCat;
    const matchSearch =
      !search.trim() ||
      String(item.testTitle || '')
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      String(item.recommendedSpecialty || '')
        .toLowerCase()
        .includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">سجل التحاليل والأشعات</h1>
          <p className="text-xs text-[#475569]">تصفح جميع تقاريرك السابقة وراجع تطور قياساتك الصحية</p>
        </div>
        <Link to="/upload" className="btn-gradient py-2.5 px-4 text-xs inline-flex items-center gap-2">
          <FileUp className="w-4 h-4" />
          <span>رفع تحليل جديد</span>
        </Link>
      </div>

      {/* شريط البحث والفلترة */}
      <div className="medical-card p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم التحليل أو التخصص..."
            className="input-field pr-10"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                selectedCat === cat
                  ? 'bg-[#0F6CBD] text-white'
                  : 'bg-slate-100 text-[#475569] hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="medical-card py-12 text-center text-sm text-[#475569]">جاري تحميل السجل...</div>
      ) : filtered.length === 0 ? (
        <div className="medical-card py-12 text-center space-y-3">
          <FileText className="w-12 h-12 text-slate-300 mx-auto" />
          <div className="font-extrabold text-base">لا توجد تحاليل محفوظة حتى الآن</div>
          <p className="text-xs text-[#475569]">ارفع أول تحليل أو أشعة ليظهر هنا تلقائياً.</p>
          <Link to="/upload" className="btn-gradient inline-block text-xs py-2.5 px-5">
            رفع تحليل الآن
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const dt = item.createdAt?.toDate
              ? item.createdAt.toDate().toLocaleString('ar-EG')
              : item.createdAtISO
              ? new Date(item.createdAtISO).toLocaleString('ar-EG')
              : 'حديثاً';
            return (
              <div key={item.id} className="medical-card flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#0F6CBD]/10 text-[#0F6CBD] flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-sm sm:text-base text-[#0F172A]">
                        {item.testTitle}
                      </h3>
                      <div className="flex items-center gap-1.5 text-xs text-[#475569] mt-0.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{dt}</span>
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      item.reviewStatus === 'تم المراجعة'
                        ? 'bg-[#15803D]/10 text-[#15803D]'
                        : 'bg-[#D97706]/10 text-[#D97706]'
                    }`}
                  >
                    {item.reviewStatus || 'تم المراجعة'}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <span className="text-xs font-bold text-[#0D9488]">{item.category}</span>
                  <Link
                    to={`/analysis/${item.id}`}
                    state={{ analysis: item }}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F6CBD] bg-[#0F6CBD]/10 px-3.5 py-2 rounded-xl hover:bg-[#0F6CBD]/20 transition"
                  >
                    <Eye className="w-4 h-4" />
                    <span>عرض التقرير</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
