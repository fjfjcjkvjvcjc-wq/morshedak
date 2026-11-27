#!/usr/bin/env node
/**
 * سكريبت التهيئة الأولية (Seed Script) لنقل البيانات من initialData.js إلى Cloud Firestore بضغطة واحدة
 *
 * طريقة التشغيل:
 * 1) تأكد من وجود ملف .env يحتوي على قيم VITE_FIREBASE_*
 * 2) لتجاوز قواعد الأمان أثناء الرفع الأولي: سجّل دخول بحساب Admin عبر SEED_ADMIN_EMAIL و SEED_ADMIN_PASSWORD
 *    أو اجعل قواعد الكتابة مفتوحة مؤقتاً أثناء التهيئة ثم أعد تطبيق firestore.rules
 * 3) نفّذ الأمر: npm run seed
 */

import 'dotenv/config';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, writeBatch, serverTimestamp } from 'firebase/firestore';
import {
  INITIAL_REFERENCE_RANGES,
  INITIAL_DOCTORS,
  INITIAL_LABS,
  INITIAL_PHARMA_JOBS,
  INITIAL_PHARMA_OFFERS,
} from '../src/data/initialData.js';

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  console.error('❌ خطأ: يرجى تعبئة متغيرات VITE_FIREBASE_* داخل ملف .env أولاً.');
  process.exit(1);
}

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function runSeed() {
  console.log('🚀 جاري بدء تهيئة بيانات منصة مرشدك الطبي (Morshedak) في Firestore...');

  if (process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) {
    const auth = getAuth(app);
    await signInWithEmailAndPassword(
      auth,
      process.env.SEED_ADMIN_EMAIL,
      process.env.SEED_ADMIN_PASSWORD
    );
    console.log('✅ تم تسجيل الدخول بحساب الإدارة بنجاح.');
  }

  const batch = writeBatch(db);

  const collections = [
    ['reference_ranges', INITIAL_REFERENCE_RANGES],
    ['doctors', INITIAL_DOCTORS],
    ['labs', INITIAL_LABS],
    ['pharma_jobs', INITIAL_PHARMA_JOBS],
    ['pharma_offers', INITIAL_PHARMA_OFFERS],
  ];

  for (const [colName, items] of collections) {
    for (const item of items) {
      const { id, ...data } = item;
      batch.set(
        doc(db, colName, id),
        { ...data, updatedAt: serverTimestamp() },
        { merge: true }
      );
    }
    console.log(`📦 تم تجهيز ${items.length} سجل في المجموعة: ${colName}`);
  }

  await batch.commit();
  console.log('🎉 تمت عملية نقل البيانات الأولية إلى Cloud Firestore بنجاح!');
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('❌ فشل تنفيذ سكريبت التهيئة:', err.message);
  process.exit(1);
});
