import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  MapPin,
  Bell,
  Globe,
  Lock,
  LogOut,
  CalendarCheck,
  Truck,
  Plus,
  Trash2,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProfilePage() {
  const { profile, isAdmin, updateUserProfile, changePassword, logout } = useAuth();

  const [name, setName] = useState(profile?.name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [city, setCity] = useState(profile?.city || 'سوهاج');
  const [newAddress, setNewAddress] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const handleSaveInfo = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await updateUserProfile({ name: name.trim(), phone: phone.trim(), city });
      setMsg('تم تحديث بياناتك الشخصية بنجاح.');
    } catch (error) {
      setErr(error?.message || 'تعذر حفظ التغييرات.');
    }
  };

  const handleAddAddress = async () => {
    if (!newAddress.trim()) return;
    const updated = [...(profile?.addresses || []), newAddress.trim()];
    await updateUserProfile({ addresses: updated });
    setNewAddress('');
    setMsg('تم حفظ العنوان الجديد.');
  };

  const handleRemoveAddress = async (idx) => {
    const updated = (profile?.addresses || []).filter((_, i) => i !== idx);
    await updateUserProfile({ addresses: updated });
  };

  const handleToggleNotif = async () => {
    await updateUserProfile({ notificationsEnabled: !(profile?.notificationsEnabled ?? true) });
  };

  const handleChangePass = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    if (newPassword.length < 6) {
      setErr('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل.');
      return;
    }
    try {
      await changePassword(newPassword);
      setNewPassword('');
      setMsg('تم تغيير كلمة المرور بنجاح.');
    } catch (error) {
      setErr(error?.message || 'يرجى إعادة تسجيل الدخول لتغيير كلمة المرور.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* بطاقة التعريف */}
      <div
        className="rounded-[20px] p-6 text-white flex flex-wrap items-center justify-between gap-4 shadow-card"
        style={{ background: 'linear-gradient(120deg, #0F6CBD, #0D9488)' }}
      >
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center">
            <User className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold">{profile?.name || 'مستخدم مرشدك'}</h1>
            <div className="text-xs text-white/85 mt-0.5">{profile?.email || profile?.phone}</div>
            <div className="inline-block bg-white/20 px-3 py-0.5 rounded-full text-xs font-bold mt-2 ltr-value">
              ملف رقم: {profile?.fileNumber || 'MR-2026'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="bg-white/15 hover:bg-white/25 text-white px-4 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition"
        >
          <LogOut className="w-4 h-4" />
          <span>تسجيل الخروج</span>
        </button>
      </div>

      {msg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-[#15803D]">
          {msg}
        </div>
      )}
      {err && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-[#DC2626]">
          {err}
        </div>
      )}

      {/* روابط سريعة */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Link to="/appointments" className="medical-card p-4 flex items-center gap-3 hover:border-[#0F6CBD]/40 transition">
          <CalendarCheck className="w-5 h-5 text-[#0F6CBD]" />
          <span className="text-xs sm:text-sm font-extrabold">سجل المواعيد</span>
        </Link>
        <Link to="/appointments" className="medical-card p-4 flex items-center gap-3 hover:border-[#0D9488]/40 transition">
          <Truck className="w-5 h-5 text-[#0D9488]" />
          <span className="text-xs sm:text-sm font-extrabold">طلباتي (سحب منزلي)</span>
        </Link>
        {isAdmin && (
          <Link to="/admin" className="medical-card p-4 flex items-center gap-3 border-[#0D9488]/30 bg-[#0D9488]/5">
            <ShieldCheck className="w-5 h-5 text-[#0D9488]" />
            <span className="text-xs sm:text-sm font-extrabold text-[#0D9488]">لوحة تحكم الإدارة</span>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* معلوماتي الشخصية */}
        <form onSubmit={handleSaveInfo} className="medical-card space-y-4">
          <h2 className="text-base font-extrabold flex items-center gap-2">
            <User className="w-4 h-4 text-[#0F6CBD]" />
            <span>معلوماتي الشخصية</span>
          </h2>
          <div>
            <label className="block text-xs font-bold mb-1">الاسم الكامل</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">رقم الموبايل</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input-field ltr-value text-right"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">المحافظة</label>
            <input value={city} onChange={(e) => setCity(e.target.value)} className="input-field" />
          </div>
          <button type="submit" className="btn-gradient w-full text-sm">
            حفظ البيانات
          </button>
        </form>

        {/* العناوين المحفوظة */}
        <div className="medical-card space-y-4">
          <h2 className="text-base font-extrabold flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#0D9488]" />
            <span>العناوين المحفوظة</span>
          </h2>
          <div className="flex gap-2">
            <input
              value={newAddress}
              onChange={(e) => setNewAddress(e.target.value)}
              placeholder="أضف عنواناً جديداً للسحب المنزلي..."
              className="input-field"
            />
            <button
              type="button"
              onClick={handleAddAddress}
              className="btn-gradient px-4 shrink-0 inline-flex items-center justify-center"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-2">
            {(profile?.addresses || []).length === 0 ? (
              <p className="text-xs text-[#475569]">لا توجد عناوين محفوظة بعد.</p>
            ) : (
              (profile?.addresses || []).map((addr, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-50 flex items-center justify-between gap-2 text-xs font-bold"
                >
                  <span>{addr}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveAddress(idx)}
                    className="text-[#DC2626] hover:bg-red-50 p-1 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* الإشعارات واللغة */}
        <div className="medical-card space-y-4">
          <h2 className="text-base font-extrabold">التفضيلات والإعدادات</h2>
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
            <div className="flex items-center gap-2.5 text-sm font-bold">
              <Bell className="w-4 h-4 text-[#0F6CBD]" />
              <span>إشعارات المواعيد وتحديثات السحب المنزلي</span>
            </div>
            <button
              type="button"
              onClick={handleToggleNotif}
              className={`w-12 h-6 rounded-full transition p-0.5 ${
                profile?.notificationsEnabled ?? true ? 'bg-[#0D9488]' : 'bg-slate-300'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition ${
                  profile?.notificationsEnabled ?? true ? '-translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
            <div className="flex items-center gap-2.5 text-sm font-bold">
              <Globe className="w-4 h-4 text-[#0F6CBD]" />
              <span>اللغة</span>
            </div>
            <span className="text-xs font-extrabold text-[#0F6CBD]">العربية (RTL)</span>
          </div>
        </div>

        {/* تغيير كلمة المرور */}
        <form onSubmit={handleChangePass} className="medical-card space-y-4">
          <h2 className="text-base font-extrabold flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#0F6CBD]" />
            <span>تغيير كلمة المرور</span>
          </h2>
          <div>
            <label className="block text-xs font-bold mb-1">كلمة المرور الجديدة</label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="6 أحرف على الأقل"
              className="input-field"
            />
          </div>
          <button type="submit" className="btn-outline w-full text-sm">
            تحديث كلمة المرور
          </button>
        </form>
      </div>
    </div>
  );
}
