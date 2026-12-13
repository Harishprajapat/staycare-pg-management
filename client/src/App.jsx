import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';

import StudentLoginPage from './pages/auth/StudentLoginPage';
import StudentRegisterPage from './pages/auth/StudentRegisterPage';
import ManagementLoginPage from './pages/auth/ManagementLoginPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';

import StudentDashboard from './pages/student/StudentDashboard';
import SubmitComplaintPage from './pages/student/SubmitComplaintPage';
import MyComplaintsPage from './pages/student/MyComplaintsPage';
import StudentComplaintDetailPage from './pages/student/StudentComplaintDetailPage';
import StudentProfilePage from './pages/student/StudentProfilePage';

import ManagementDashboard from './pages/management/ManagementDashboard';
import ManageComplaintsPage from './pages/management/ManageComplaintsPage';
import ManageComplaintDetailPage from './pages/management/ManageComplaintDetailPage';
import ManageStudentsPage from './pages/management/ManageStudentsPage';
import ManagePropertiesRoomsPage from './pages/management/ManagePropertiesRoomsPage';
import AuditReportsPage from './pages/management/AuditReportsPage';

const FullPageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50">
    <div className="flex flex-col items-center gap-3">
      <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      <p className="text-sm font-medium text-slate-600">Loading StayCare...</p>
    </div>
  </div>
);

const ProtectedRoute = ({ allowedRoles, children }) => {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (!user) {
    return <Navigate to={allowedRoles.includes('student') ? '/login' : '/management/login'} replace />;
  }
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'student' ? '/student' : '/management'} replace />;
  }
  return children;
};

const PublicOnlyRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (user) {
    return <Navigate to={user.role === 'student' ? '/student' : '/management'} replace />;
  }
  return children;
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
          <Routes>
            {/* Public / Auth Routes */}
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <StudentLoginPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicOnlyRoute>
                  <StudentRegisterPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/management/login"
              element={
                <PublicOnlyRoute>
                  <ManagementLoginPage />
                </PublicOnlyRoute>
              }
            />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Student Portal Routes */}
            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/submit"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <SubmitComplaintPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/complaints"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <MyComplaintsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/complaints/:id"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentComplaintDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/profile"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentProfilePage />
                </ProtectedRoute>
              }
            />

            {/* Management Dashboard Routes */}
            <Route
              path="/management"
              element={
                <ProtectedRoute allowedRoles={['management', 'admin']}>
                  <ManagementDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/management/complaints"
              element={
                <ProtectedRoute allowedRoles={['management', 'admin']}>
                  <ManageComplaintsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/management/complaints/:id"
              element={
                <ProtectedRoute allowedRoles={['management', 'admin']}>
                  <ManageComplaintDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/management/students"
              element={
                <ProtectedRoute allowedRoles={['management', 'admin']}>
                  <ManageStudentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/management/properties"
              element={
                <ProtectedRoute allowedRoles={['management', 'admin']}>
                  <ManagePropertiesRoomsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/management/audit-reports"
              element={
                <ProtectedRoute allowedRoles={['management', 'admin']}>
                  <AuditReportsPage />
                </ProtectedRoute>
              }
            />

            {/* Default fallback */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
