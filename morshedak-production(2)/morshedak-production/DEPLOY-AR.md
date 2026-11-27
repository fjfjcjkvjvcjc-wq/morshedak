# دليل إعداد ونشر منصة "مرشدك الطبي (Morshedak)"

## 1. إعداد مشروع Firebase وتفعيل الخدمات
1. افتح [Firebase Console](https://console.firebase.google.com/) وأنشئ مشروعاً جديداً باسم `morshedak-prod`.
2. من **Project Settings > General > Your apps** أضف تطبيق ويب (`</>`) وانسخ قيم الإعدادات الست:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
3. من قائمة **Build** فعّل الخدمات التالية:
   - **Authentication > Sign-in method**: فعّل `Email/Password` و `Google` و `Phone`.
   - **Firestore Database**: أنشئ قاعدة بيانات في وضع Production، ثم انسخ محتوى ملف `firestore.rules` إلى تبويب **Rules** واضغط **Publish**.
   - **Storage**: فعّل التخزين، ثم انسخ محتوى ملف `storage.rules` إلى تبويب **Rules** واضغط **Publish**.

## 2. تعيين حساب الإدارة (Admin) وتهيئة البيانات (Seed)
1. سجّل حسابك الأول داخل الموقع من شاشة التسجيل.
2. افتح **Firestore Database > users > {uid}** وعدّل حقل `role` من `"user"` إلى `"admin"`.
3. ادخل إلى صفحة `/admin` واضغط زر **"تهيئة البيانات الأولية (Seed)"** لنقل النطاقات المرجعية والأطباء والمعامل والوظائف والعروض بضغطة واحدة (أو شغّل `npm run seed` محلياً بعد ضبط `.env`).

## 3. رفع المشروع على Cloudflare Pages
1. ارفع مجلد المشروع إلى مستودع GitHub (تأكد أن ملف `.env` غير مرفوع — هو مضاف بالفعل في `.gitignore`).
2. افتح **Cloudflare Dashboard > Workers & Pages > Create > Pages > Connect to Git** واختر المستودع.
3. اضبط إعدادات البناء:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. من **Settings > Environment variables** أضف المتغيرات التالية (في Production و Preview):
   - متغيرات الواجهة الأمامية: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`
   - متغير السيرفر السري للذكاء الاصطناعي (بدون بادئة `VITE_`):
     - `GEMINI_API_KEY`: مفتاح API من [Google AI Studio](https://aistudio.google.com/apikey)
     - `GEMINI_MODEL`: `gemini-2.5-flash` (اختياري)
5. اضغط **Save and Deploy**. سيقوم Cloudflare Pages تلقائياً بنشر الواجهة الأمامية وتفعيل دالة السيرفر `/api/analyze` من مجلد `functions/api/analyze.js`.

## 4. ربط دومين Cloudflare Pages داخل Firebase Authorized Domains
1. بعد اكتمال النشر، انسخ رابط الموقع (مثل `morshedak.pages.dev` أو الدومين المخصص الخاص بك).
2. افتح **Firebase Console > Authentication > Settings > Authorized domains**.
3. اضغط **Add domain** وأضف دومين Cloudflare Pages الخاص بك حتى يعمل تسجيل الدخول بجوجل ورقم الموبايل بدون أخطاء `auth/unauthorized-domain`.
