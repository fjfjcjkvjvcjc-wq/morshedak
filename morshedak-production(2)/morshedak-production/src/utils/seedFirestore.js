import { doc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase.js';
import {
  INITIAL_REFERENCE_RANGES,
  INITIAL_DOCTORS,
  INITIAL_LABS,
  INITIAL_PHARMA_JOBS,
  INITIAL_PHARMA_OFFERS,
} from '../data/initialData.js';

/**
 * تهيئة البيانات الأولية في Firestore بضغطة واحدة (تُستدعى من لوحة الإدارة Admin Panel)
 */
export async function seedFirestoreFromClient() {
  if (!db) {
    throw new Error('Firebase غير مُعد بعد. يرجى إضافة متغيرات البيئة VITE_FIREBASE_*.');
  }

  const batch = writeBatch(db);

  for (const item of INITIAL_REFERENCE_RANGES) {
    const { id, ...data } = item;
    batch.set(
      doc(db, 'reference_ranges', id),
      { ...data, updatedAt: serverTimestamp() },
      { merge: true }
    );
  }

  for (const item of INITIAL_DOCTORS) {
    const { id, ...data } = item;
    batch.set(
      doc(db, 'doctors', id),
      { ...data, updatedAt: serverTimestamp() },
      { merge: true }
    );
  }

  for (const item of INITIAL_LABS) {
    const { id, ...data } = item;
    batch.set(
      doc(db, 'labs', id),
      { ...data, updatedAt: serverTimestamp() },
      { merge: true }
    );
  }

  for (const item of INITIAL_PHARMA_JOBS) {
    const { id, ...data } = item;
    batch.set(
      doc(db, 'pharma_jobs', id),
      { ...data, updatedAt: serverTimestamp() },
      { merge: true }
    );
  }

  for (const item of INITIAL_PHARMA_OFFERS) {
    const { id, ...data } = item;
    batch.set(
      doc(db, 'pharma_offers', id),
      { ...data, updatedAt: serverTimestamp() },
      { merge: true }
    );
  }

  await batch.commit();

  return {
    reference_ranges: INITIAL_REFERENCE_RANGES.length,
    doctors: INITIAL_DOCTORS.length,
    labs: INITIAL_LABS.length,
    pharma_jobs: INITIAL_PHARMA_JOBS.length,
    pharma_offers: INITIAL_PHARMA_OFFERS.length,
  };
}
