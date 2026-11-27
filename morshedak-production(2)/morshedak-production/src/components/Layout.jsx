import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  CalendarCheck,
  Headphones,
  User,
  FileUp,
  FlaskConical,
  Truck,
  Stethoscope,
  BriefcaseMedical,
  History,
  Bell,
  ShieldCheck,
  ChevronRight,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const SIDEBAR_LINKS = [
  { to: '/', label: 'الرئيسية', icon: Home },
  { to: '/upload', label: 'رفع التحليل / الأشعة', icon: FileUp },
  { to: '/history', label: 'سجل التحاليل السابقة', icon: History },
  { to: '/labs', label: 'حجز معمل', icon: FlaskConical },
  { to: '/home-visit', label: 'سحب منزلي', icon: Truck },
  { to: '/doctors', label: 'احجز دكتور', icon: Stethoscope },
  { to: '/appointments', label: 'مواعيدي', icon: CalendarCheck },
  { to: '/pharma', label: 'التسويق الدوائي', icon: BriefcaseMedical },
  { to: '/support', label: 'الدعم الفني', icon: Headphones },
  { to: '/profile', label: 'حسابي', icon: User },
];

const MOBILE_TABS = [
  { to: '/', label: 'الرئيسية', icon: Home },
  { to: '/appointments', label: 'مواعيدي', icon: CalendarCheck },
  { to: '/support', label: 'الدعم الفني', icon: Headphones },
  { to: '/profile', label: 'حسابي', icon: User },
];

export default function Layout({ children }) {
  const { profile, isAdmin, demoMode, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);

  const isRootTab = ['/', '/appointments', '/support', '/profile'].includes(location.pathname);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col lg:flex-row">
      {/* القائمة الجانبية للتابلت والديسكتوب (Split / Dashboard View) */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-72 lg:fixed lg:inset-y-0 lg:right-0 bg-white border-l border-slate-200/80 z-30">
        <div className="p-5 border-b border-slate-100 flex items-center gap-3">
          <img src="/logo.svg" alt="مرشدك الطبي" className="w-11 h-11 shrink-0" />
          <div>
            <div className="text-lg font-extrabold text-[#0F6CBD] leading-tight">Morshedak</div>
            <div className="text-xs font-semibold text-[#475569]">مرشدك الطبي الذكي</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {SIDEBAR_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-[14px] text-sm font-bold transition ${
                    isActive
                      ? 'bg-[#0F6CBD]/10 text-[#0F6CBD]'
                      : 'text-[#475569] hover:bg-slate-50 hover:text-[#0F172A]'
                  }`
                }
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-[14px] text-sm font-bold transition mt-2 border border-[#0D9488]/20 ${
                  isActive
                    ? 'bg-[#0D9488] text-white'
                    : 'bg-[#0D9488]/10 text-[#0D9488] hover:bg-[#0D9488]/20'
                }`
              }
            >
              <ShieldCheck className="w-5 h-5 shrink-0" />
              <span>لوحة تحكم الإدارة</span>
            </NavLink>
          )}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <div className="flex items-center justify-between gap-2 bg-slate-50 rounded-[14px] p-3">
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">{profile?.name || 'مستخدم مرشدك'}</div>
              <div className="text-xs text-[#475569] ltr-value">{profile?.fileNumber || 'MR-2026'}</div>
            </div>
            <button
              onClick={logout}
              title="تسجيل الخروج"
              className="p-2 rounded-xl text-slate-500 hover:bg-red-50 hover:text-[#DC2626] transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* المحتوى الرئيسي */}
      <div className="flex-1 flex flex-col lg:mr-72 min-h-screen">
        {/* الهيدر العلوي */}
        <header className="no-print sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200/70 px-4 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {!isRootTab && (
              <button
                onClick={() => navigate(-1)}
                className="w-9 h-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-[#0F6CBD] hover:bg-slate-50"
                aria-label="رجوع"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
            <Link to="/" className="flex items-center gap-2.5 lg:hidden">
              <img src="/logo.svg" alt="مرشدك" className="w-9 h-9" />
              <div>
                <div className="text-base font-extrabold text-[#0F6CBD] leading-none">مرشدك</div>
                <div className="text-[11px] font-semibold text-[#475569]">Morshedak</div>
              </div>
            </Link>
            <div className="hidden lg:block">
              <h1 className="text-base font-extrabold text-[#0F172A]">
                مرحباً، {profile?.name || 'بك في مرشدك الطبي'}
              </h1>
              <p className="text-xs text-[#475569]">
                رفيقك الرقمي الذكي لقراءة التحاليل والأشعات وحجز الخدمات الطبية
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 relative">
            {demoMode && (
              <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                وضع المعاينة التجريبية (أضف مفاتيح Firebase)
              </span>
            )}
            {isAdmin && (
              <Link
                to="/admin"
                className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#0D9488]/10 text-[#0D9488] text-xs font-bold"
              >
                <ShieldCheck className="w-4 h-4" />
                الإدارة
              </Link>
            )}
            <button
              onClick={() => setNotifOpen((v) => !v)}
              className="relative w-10 h-10 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-[#0F172A] hover:bg-slate-50 transition"
              aria-label="الإشعارات"
            >
              <Bell className="w-5 h-5" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#0F6CBD] ring-2 ring-white absolute top-2 left-2" />
            </button>

            {notifOpen && (
              <div className="absolute left-0 top-12 w-72 bg-white rounded-[16px] shadow-xl border border-slate-100 p-4 z-40">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-extrabold">الإشعارات</span>
                  <button
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-[#0F6CBD] font-bold"
                  >
                    إغلاق
                  </button>
                </div>
                <div className="space-y-2 text-xs text-[#475569]">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="font-bold text-[#0F172A]">مرحباً بك في مرشدك الطبي</div>
                    <div>يمكنك الآن رفع صورة التحليل أو الأشعة للحصول على قراءة مبدئية فورية.</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* جسم الصفحة */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 lg:px-8 py-5 pb-24 lg:pb-10">
          {children}
        </main>

        {/* شريط التنقل السفلي الثابت على الموبايل */}
        <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200/80 z-30 px-2 py-2 flex items-center justify-around shadow-[0_-4px_16px_rgba(15,23,42,0.05)]">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.to === '/'}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 px-3 py-1 rounded-xl text-[11px] font-bold transition ${
                    isActive ? 'text-[#0F6CBD]' : 'text-[#475569]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div
                      className={`w-10 h-1 rounded-full mb-0.5 transition ${
                        isActive ? 'bg-[#0F6CBD]' : 'bg-transparent'
                      }`}
                    />
                    <Icon className="w-5 h-5" />
                    <span>{tab.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
