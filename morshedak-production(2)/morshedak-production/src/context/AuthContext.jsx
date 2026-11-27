import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  updatePassword,
  RecaptchaVerifier,
  signInWithPhoneNumber,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '../firebase.js';

const AuthContext = createContext(null);

function generateFileNumber(uid = '') {
  const suffix = (uid.slice(0, 4) || String(Math.floor(1000 + Math.random() * 9000))).toUpperCase();
  return `MR-${new Date().getFullYear()}-${suffix}`;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(!isFirebaseConfigured);

  const ensureUserDoc = useCallback(async (firebaseUser, extra = {}) => {
    if (!db || !firebaseUser) return null;
    const ref = doc(db, 'users', firebaseUser.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      setProfile({ id: snap.id, ...data });
      return data;
    }
    const newProfile = {
      uid: firebaseUser.uid,
      name: extra.name || firebaseUser.displayName || 'مستخدم مرشدك',
      email: firebaseUser.email || '',
      phone: extra.phone || firebaseUser.phoneNumber || '',
      fileNumber: generateFileNumber(firebaseUser.uid),
      role: 'user',
      city: extra.city || 'سوهاج',
      addresses: [],
      notificationsEnabled: true,
      language: 'ar',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, newProfile);
    setProfile(newProfile);
    return newProfile;
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setDemoMode(true);
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          await ensureUserDoc(firebaseUser);
        } catch (err) {
          console.error('Error loading user profile:', err);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsub();
  }, [ensureUserDoc]);

  const loginWithEmail = async (email, password) => {
    if (demoMode) {
      const mockUser = { uid: 'demo-user', email, displayName: 'أحمد محمود (تجريبي)' };
      setUser(mockUser);
      setProfile({
        uid: 'demo-user',
        name: 'أحمد محمود',
        email,
        phone: '01001234567',
        fileNumber: 'MR-2026-DEMO',
        role: email.includes('admin') ? 'admin' : 'user',
        city: 'سوهاج',
        addresses: ['سوهاج - شارع الجمهورية - عمارة 12'],
        notificationsEnabled: true,
        language: 'ar',
      });
      return mockUser;
    }
    const cred = await signInWithEmailAndPassword(auth, email, password);
    await ensureUserDoc(cred.user);
    return cred.user;
  };

  const registerWithEmail = async ({ name, email, phone, password, city }) => {
    if (demoMode) {
      const mockUser = { uid: 'demo-user', email, displayName: name };
      setUser(mockUser);
      setProfile({
        uid: 'demo-user',
        name,
        email,
        phone,
        fileNumber: generateFileNumber('DEMO'),
        role: 'user',
        city: city || 'سوهاج',
        addresses: [],
        notificationsEnabled: true,
        language: 'ar',
      });
      return mockUser;
    }
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (name) {
      await updateProfile(cred.user, { displayName: name });
    }
    await ensureUserDoc(cred.user, { name, phone, city });
    return cred.user;
  };

  const loginWithGoogle = async () => {
    if (demoMode) {
      return loginWithEmail('demo@morshedak.app', 'demo');
    }
    const cred = await signInWithPopup(auth, googleProvider);
    await ensureUserDoc(cred.user);
    return cred.user;
  };

  const sendPhoneOtp = async (phoneNumber, recaptchaContainerId = 'recaptcha-container') => {
    if (demoMode) {
      return {
        confirm: async () => {
          const mockUser = { uid: 'demo-phone', phoneNumber, displayName: 'مستخدم الهاتف' };
          setUser(mockUser);
          setProfile({
            uid: 'demo-phone',
            name: 'مستخدم مرشدك',
            email: '',
            phone: phoneNumber,
            fileNumber: generateFileNumber('PHON'),
            role: 'user',
            city: 'سوهاج',
            addresses: [],
            notificationsEnabled: true,
            language: 'ar',
          });
          return { user: mockUser };
        },
      };
    }
    if (!window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, recaptchaContainerId, {
        size: 'invisible',
      });
    }
    return signInWithPhoneNumber(auth, phoneNumber, window.recaptchaVerifier);
  };

  const resetPassword = async (email) => {
    if (demoMode) return true;
    await sendPasswordResetEmail(auth, email);
    return true;
  };

  const changePassword = async (newPass) => {
    if (demoMode) return true;
    if (!auth.currentUser) throw new Error('يرجى تسجيل الدخول أولاً');
    await updatePassword(auth.currentUser, newPass);
    return true;
  };

  const updateUserProfile = async (updates) => {
    const safeUpdates = { ...updates };
    delete safeUpdates.role; // حماية الدور من التعديل المباشر
    if (demoMode) {
      setProfile((prev) => ({ ...prev, ...safeUpdates }));
      return;
    }
    if (!user) return;
    await updateDoc(doc(db, 'users', user.uid), {
      ...safeUpdates,
      updatedAt: serverTimestamp(),
    });
    setProfile((prev) => ({ ...prev, ...safeUpdates }));
  };

  const logout = async () => {
    if (!demoMode && auth) {
      await signOut(auth);
    }
    setUser(null);
    setProfile(null);
  };

  const value = {
    user,
    profile,
    loading,
    demoMode,
    isAdmin: profile?.role === 'admin',
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    sendPhoneOtp,
    resetPassword,
    changePassword,
    updateUserProfile,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
