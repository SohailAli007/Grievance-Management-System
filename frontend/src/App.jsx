import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Sidebar from './components/Sidebar.jsx';
import Footer from './components/Footer.jsx';
import Login from './pages/auth/Login.jsx';
import Register from './pages/auth/Register.jsx';
import FileComplaint from './pages/citizen/FileComplaint.jsx';
import TrackComplaint from './pages/citizen/TrackComplaint.jsx';
import Profile from './pages/citizen/Profile.jsx';
import Settings from './pages/citizen/Settings.jsx';
import Support from './pages/citizen/Support.jsx';
import AboutUs from './pages/citizen/AboutUs.jsx';
import OfficerDashboard from './pages/officer/OfficerDashboard.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import { useAuth } from './context/AuthContext.jsx';
import AuthPage from './pages/auth/AuthPage.jsx';
import CitizenLayout from './components/CitizenLayout.jsx';

function AppLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-primary-50 via-slate-50 to-primary-100">
      <Navbar />
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">{children}</main>
      </div>
      <Footer />
    </div>
  );
}

import { Toaster } from 'react-hot-toast';

function App() {
  const { role } = useAuth();

  const defaultRoute =
    role === 'ADMIN' ? '/admin' :
      (role === 'ADMIN_OFFICER' || role === 'FIELD_OFFICER') ? '/officer' :
        '/citizen/file-complaint';

  return (
    <>
      <Toaster position="top-right" reverseOrder={false} />
      <Routes>
        <Route path="/" element={<Navigate to={defaultRoute} replace />} />
        <Route path="/login" element={<AuthPage initialMode="login" />} />
        <Route path="/register" element={<AuthPage initialMode="register" />} />

        <Route
          path="/citizen/file-complaint"
          element={
            <ProtectedRoute allowedRoles={['CITIZEN']}>
              <CitizenLayout>
                <FileComplaint />
              </CitizenLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/citizen/profile"
          element={
            <ProtectedRoute allowedRoles={['CITIZEN']}>
              <CitizenLayout>
                <Profile />
              </CitizenLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/citizen/track-complaints"
          element={
            <ProtectedRoute allowedRoles={['CITIZEN']}>
              <CitizenLayout>
                <TrackComplaint />
              </CitizenLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/citizen/settings"
          element={
            <ProtectedRoute allowedRoles={['CITIZEN']}>
              <CitizenLayout>
                <Settings />
              </CitizenLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/citizen/help"
          element={
            <ProtectedRoute allowedRoles={['CITIZEN']}>
              <CitizenLayout>
                <Support />
              </CitizenLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/citizen/about"
          element={
            <ProtectedRoute allowedRoles={['CITIZEN']}>
              <CitizenLayout>
                <AboutUs />
              </CitizenLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/officer"
          element={
            <ProtectedRoute allowedRoles={['ADMIN_OFFICER', 'FIELD_OFFICER']}>
              <AppLayout>
                <OfficerDashboard />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to={defaultRoute} replace />} />
      </Routes>
    </>
  );
}

export default App;
