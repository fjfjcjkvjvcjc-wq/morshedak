# منصة مرشدك الطبي (Morshedak) — النسخة الإنتاجية

منصة صحية رقمية متكاملة (React + Vite + Tailwind CSS + Firebase + Cloudflare Pages + Gemini Vision AI) باللغة العربية (`RTL`) لقراءة التحاليل والأشعات بالذكاء الاصطناعي، حجز المعامل، السحب المنزلي مع تتبع لحظي، حجز الأطباء، والتسويق الدوائي (Pharma Hub).

## هيكل المشروع
- `src/firebase.js`: تهيئة Firebase (Auth, Firestore, Storage) عبر متغيرات البيئة `VITE_FIREBASE_*`.
- `functions/api/analyze.js`: دالة Cloudflare Pages Function (`/api/analyze`) تستدعي Gemini Vision API بأمان لقراءة التحاليل والأشعات (JPG, PNG, PDF).
- `firestore.rules` و `storage.rules`: قواعد الأمان الإنتاجية لكل مستخدم ولصلاحية الإدارة (`admin`).
- `scripts/seed.mjs` و `src/utils/seedFirestore.js`: سكريبت وأداة التهيئة الأولية لنقل البيانات إلى Firestore بضغطة واحدة.
- `public/_redirects`: توجيه React Router على Cloudflare Pages.

## التشغيل المحلي
```bash
npm install
cp .env.example .env
# عدّل ملف .env بمفاتيح Firebase الخاصة بك
npm run dev
```

لإرشادات الإعداد والرفع الكاملة على Firebase و Cloudflare Pages، راجع ملف `DEPLOY-AR.md`.
