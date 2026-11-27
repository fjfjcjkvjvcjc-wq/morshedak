import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Phone, User, MapPin, KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthPage() {
  const { loginWithEmail, registerWithEmail, loginWithGoogle, sendPhoneOtp, resetPassword, demoMode } =
    useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // login | register | phone | reset
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('سوهاج');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmationResult, setConfirmationResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email.trim(), password);
        navigate('/');
      } else if (mode === 'register') {
        if (password.length < 6) throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
        await registerWithEmail({ name: name.trim(), email: email.trim(), phone: phone.trim(), password, city });
        navigate('/');
      } else if (mode === 'reset') {
        await resetPassword(email.trim());
        setInfo('تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني.');
      } else if (mode === 'phone') {
        if (!confirmationResult) {
          const formatted = phone.startsWith('+') ? phone : `+2${phone.replace(/^0/, '0')}`;
          const res = await sendPhoneOtp(formatted);
          setConfirmationResult(res);
          setInfo('تم إرسال رمز التحقق (OTP) إلى رقم هاتفك.');
        } else {
          await confirmationResult.confirm(otp);
          navigate('/');
        }
      }
    } catch (err) {
      setError(err?.message || 'حدث خطأ أثناء المصادقة. تأكد من صحة البيانات.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      await loginWithGoogle();
      navigate('/');
    } catch (err) {
      setError(err?.message || 'تعذر تسجيل الدخول عبر جوجل.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 lg:p-8">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 bg-white rounded-[24px] shadow-card border border-slate-100 overflow-hidden">
        {/* الجانب التعريفي (يظهر بوضوح على التابلت والديسكتوب) */}
        <div
          className="p-8 lg:p-10 text-white flex flex-col justify-between"
          style={{ background: 'linear-gradient(135deg, #0F6CBD 0%, #0D9488 100%)' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white p-2 flex items-center justify-center shadow">
              <img src="/logo.svg" alt="Morshedak" className="w-full h-full" />
            </div>
            <div>
              <div className="text-xl font-extrabold leading-none">Morshedak</div>
              <div className="text-xs text-white/85 font-semibold mt-1">مرشدك الطبي</div>
            </div>
          </div>

          <div className="my-8 space-y-4">
            <h1 className="text-2xl lg:text-3xl font-extrabold leading-snug">
              اقرأ تحاليلك وأشعاتك بوضوح، واحجز طبيبك أو معملك في خطوات بسيطة
            </h1>
            <p className="text-sm text-white/90 leading-relaxed">
              منصة صحية رقمية متكاملة تعتمد على الذكاء الاصطناعي لتبسيط نتائج التحاليل الطبية، توجيهك
              للتخصص الأنسب، وطلب خدمة السحب المنزلي لكبار السن والمرضى مع تتبع لحظي.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2 text-xs font-bold">
              <div className="bg-white/15 backdrop-blur-sm rounded-xl p-3">قراءة التحاليل والأشعات بالذكاء الاصطناعي</div>
              <div className="bg-white/15 backdrop-blur-sm rounded-xl p-3">تتبع لحظي لطلبات السحب المنزلي</div>
              <div className="bg-white/15 backdrop-blur-sm rounded-xl p-3">توصية ذكية بالطبيب المناسب</div>
              <div className="bg-white/15 backdrop-blur-sm rounded-xl p-3">مركز التسويق الدوائي والفرص</div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-white/80">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>بياناتك وملفاتك الطبية مشفرة ومحمية بحسابك الخاص فقط.</span>
          </div>
        </div>

        {/* نموذج المصادقة */}
        <div className="p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-2xl font-extrabold text-[#0F172A]">
              {mode === 'login' && 'تسجيل الدخول'}
              {mode === 'register' && 'إنشاء حساب جديد'}
              {mode === 'phone' && 'الدخول برقم الموبايل'}
              {mode === 'reset' && 'استعادة كلمة المرور'}
            </h2>
            <p className="text-sm text-[#475569] mt-1">
              {demoMode
                ? 'وضع المعاينة مفعّل: يمكنك الدخول بأي بريد لتجربة المنصة (استخدم admin@morshedak.app لتجربة لوحة الإدارة).'
                : 'أدخل بياناتك للوصول إلى ملفك الطبي ونتائج تحاليلك.'}
            </p>
          </div>

          {/* أزرار التبديل السريع */}
          <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-[14px] mb-5 text-xs font-bold">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); setInfo(''); }}
              className={`py-2 rounded-[10px] transition ${
                mode === 'login' ? 'bg-white text-[#0F6CBD] shadow-sm' : 'text-[#475569]'
              }`}
            >
              البريد الإلكتروني
            </button>
            <button
              type="button"
              onClick={() => { setMode('phone'); setError(''); setInfo(''); }}
              className={`py-2 rounded-[10px] transition ${
                mode === 'phone' ? 'bg-white text-[#0F6CBD] shadow-sm' : 'text-[#475569]'
              }`}
            >
              رقم الموبايل
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); setInfo(''); }}
              className={`py-2 rounded-[10px] transition ${
                mode === 'register' ? 'bg-white text-[#0F6CBD] shadow-sm' : 'text-[#475569]'
              }`}
            >
              حساب جديد
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1.5">الاسم الكامل</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="مثال: أحمد محمود"
                      className="input-field pr-10"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#0F172A] mb-1.5">رقم الموبايل</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="010xxxxxxxx"
                        className="input-field pr-10 ltr-value text-right"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0F172A] mb-1.5">المحافظة</label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="input-field pr-10"
                      >
                        <option value="سوهاج">سوهاج</option>
                        <option value="أسيوط">أسيوط</option>
                        <option value="القاهرة">القاهرة</option>
                        <option value="الجيزة">الجيزة</option>
                        <option value="الإسكندرية">الإسكندرية</option>
                      </select>
                    </div>
                  </div>
                </div>
              </>
            )}

            {mode !== 'phone' && (
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">البريد الإلكتروني</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="input-field pr-10 ltr-value text-right"
                  />
                </div>
              </div>
            )}

            {mode === 'phone' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                    رقم الموبايل (مع كود الدولة)
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+2010xxxxxxxx"
                      className="input-field pr-10 ltr-value text-right"
                    />
                  </div>
                </div>
                {confirmationResult && (
                  <div>
                    <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                      رمز التحقق (OTP)
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                      <input
                        type="text"
                        required
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        placeholder="أدخل الكود المكون من 6 أرقام"
                        className="input-field pr-10 ltr-value text-right"
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            {(mode === 'login' || mode === 'register') && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-[#0F172A]">كلمة المرور</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => setMode('reset')}
                      className="text-xs font-bold text-[#0F6CBD] hover:underline"
                    >
                      نسيت كلمة المرور؟
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-field pr-10"
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-[#DC2626]">
                {error}
              </div>
            )}
            {info && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-[#15803D]">
                {info}
              </div>
            )}

            <button type="submit" disabled={busy} className="btn-gradient w-full">
              {busy
                ? 'جاري التنفيذ...'
                : mode === 'login'
                ? 'تسجيل الدخول'
                : mode === 'register'
                ? 'إنشاء الحساب'
                : mode === 'reset'
                ? 'إرسال رابط الاستعادة'
                : confirmationResult
                ? 'تأكيد رمز التحقق'
                : 'إرسال رمز التحقق'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px bg-slate-200 flex-1" />
            <span className="text-xs text-[#475569] font-semibold">أو</span>
            <div className="h-px bg-slate-200 flex-1" />
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={busy}
            className="btn-outline w-full flex items-center justify-center gap-2 text-sm"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
              />
            </svg>
            <span>المتابعة باستخدام حساب Google</span>
          </button>

          <div id="recaptcha-container" />
        </div>
      </div>
    </div>
  );
}
