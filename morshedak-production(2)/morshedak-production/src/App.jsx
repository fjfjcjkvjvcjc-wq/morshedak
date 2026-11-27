import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

import AuthPage from './pages/AuthPage.jsx';
import HomePage from './pages/HomePage.jsx';
import UploadPage from './pages/UploadPage.jsx';
import ResultPage from './pages/ResultPage.jsx';
import HistoryPage from './pages/HistoryPage.jsx';
import LabsPage from './pages/LabsPage.jsx';
import HomeVisitPage from './pages/HomeVisitPage.jsx';
import TrackingPage from './pages/TrackingPage.jsx';
import DoctorsPage from './pages/DoctorsPage.jsx';
import AppointmentsPage from './pages/AppointmentsPage.jsx';
import PharmaPage from './pages/PharmaPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import SupportPage from './pages/SupportPage.jsx';
import AdminPage from './pages/AdminPage.jsx';

function WithLayout({ children, requireAdmin = false }) {
  return (
    <ProtectedRoute requireAdmin={requireAdmin}>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />

          <Route path="/" element={<WithLayout><HomePage /></WithLayout>} />
          <Route path="/upload" element={<WithLayout><UploadPage /></WithLayout>} />
          <Route path="/analysis/:id" element={<WithLayout><ResultPage /></WithLayout>} />
          <Route path="/history" element={<WithLayout><HistoryPage /></WithLayout>} />
          <Route path="/labs" element={<WithLayout><LabsPage /></WithLayout>} />
          <Route path="/home-visit" element={<WithLayout><HomeVisitPage /></WithLayout>} />
          <Route path="/tracking/:id" element={<WithLayout><TrackingPage /></WithLayout>} />
          <Route path="/doctors" element={<WithLayout><DoctorsPage /></WithLayout>} />
          <Route path="/appointments" element={<WithLayout><AppointmentsPage /></WithLayout>} />
          <Route path="/pharma" element={<WithLayout><PharmaPage /></WithLayout>} />
          <Route path="/profile" element={<WithLayout><ProfilePage /></WithLayout>} />
          <Route path="/support" element={<WithLayout><SupportPage /></WithLayout>} />
          <Route
            path="/admin"
            element={
              <WithLayout requireAdmin>
                <AdminPage />
              </WithLayout>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
