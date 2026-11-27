import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children, requireAdmin = false }) {
  const { user, isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] gap-3">
        <img src="/logo.svg" alt="مرشدك" className="w-16 h-16 animate-pulse" />
        <p className="text-sm font-bold text-[#475569]">جاري تحميل مرشدك الطبي...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="medical-card max-w-lg mx-auto my-12 text-center space-y-3">
        <h2 className="text-xl font-extrabold text-[#DC2626]">غير مصرح بالوصول</h2>
        <p className="text-sm text-[#475569]">
          هذه الصفحة مخصصة لمسؤولي النظام (Admin) فقط. يرجى تعيين حقل <code className="ltr-value">role: "admin"</code> لحسابك في Firestore.
        </p>
      </div>
    );
  }

  return children;
}
