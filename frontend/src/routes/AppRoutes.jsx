import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from '../layouts/AppLayout';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import LoginPage from '../pages/auth/LoginPage';
import OtpVerificationPage from '../pages/auth/OtpVerificationPage';
import RegisterPage from '../pages/auth/RegisterPage';
import CallsPage from '../pages/calls/CallsPage';
import ContactsPage from '../pages/contacts/ContactsPage';
import ArchivedChatsPage from '../pages/dashboard/ArchivedChatsPage';
import ChatDashboardPage from '../pages/dashboard/ChatDashboardPage';
import StarredMessagesPage from '../pages/dashboard/StarredMessagesPage';
import GroupsPage from '../pages/groups/GroupsPage';
import AboutPage from '../pages/settings/AboutPage';
import AccountSettingsPage from '../pages/settings/AccountSettingsPage';
import LinkedDevicesPage from '../pages/settings/LinkedDevicesPage';
import NotificationsSettingsPage from '../pages/settings/NotificationsSettingsPage';
import PrivacySecurityPage from '../pages/settings/PrivacySecurityPage';
import ProfilePage from '../pages/settings/ProfilePage';
import { useAuthStore } from '../store/useAuthStore';

function ProtectedRoute({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Authentication Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-otp" element={<OtpVerificationPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Main Application Routes */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/chats" element={<ChatDashboardPage />} />
        <Route path="/contacts" element={<ContactsPage />} />
        <Route path="/groups" element={<GroupsPage />} />
        <Route path="/calls" element={<CallsPage />} />
        <Route path="/archived" element={<ArchivedChatsPage />} />
        <Route path="/starred" element={<StarredMessagesPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<AccountSettingsPage />} />
        <Route path="/settings/privacy" element={<PrivacySecurityPage />} />
        <Route path="/settings/devices" element={<LinkedDevicesPage />} />
        <Route path="/settings/notifications" element={<NotificationsSettingsPage />} />
        <Route path="/about" element={<AboutPage />} />
      </Route>

      <Route path="/" element={<Navigate to="/chats" replace />} />
      <Route path="*" element={<Navigate to="/chats" replace />} />
    </Routes>
  );
}
