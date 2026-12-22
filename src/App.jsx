import React from 'react';
import { useApp } from './context/AppContext';
import { Navigation } from './components/Navigation';
import { Footer } from './components/Footer';
import { Modal } from './components/Modal';
import { RequestProgress } from './components/RequestProgress';
import { GuestOnlyRoute, ProtectedRoute } from './components/ProtectedRoute';
import { isAuthPage as checkIsAuthPage } from './routes/routeConfig';

import { HomePage } from './pages/HomePage';
import { UniversitiesPage } from './pages/UniversitiesPage';
import { UniversityDetailPage } from './pages/UniversityDetailPage';
import { MajorsPage } from './pages/MajorsPage';
import { ScholarshipsPage } from './pages/ScholarshipsPage';
import { EventsPage } from './pages/EventsPage';
import { AiGuidancePage } from './pages/AiGuidancePage';
import { FavoritesPage } from './pages/FavoritesPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuthPage } from './pages/AuthPage';
import { VerifyEmailPage } from './pages/VerifyEmailPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';

function AppContent() {
  const { currentPage } = useApp();

  if (currentPage === 'verify-email') {
    return (
      <div className="min-h-screen bg-[#f8fbfe] text-[#071b38]">
        <VerifyEmailPage />
        <Modal />
      </div>
    );
  }

  if (currentPage === 'reset-password') {
    return (
      <div className="min-h-screen bg-[#f8fbfe] text-[#071b38]">
        <ResetPasswordPage />
        <Modal />
      </div>
    );
  }

  if (checkIsAuthPage(currentPage)) {
    return (
      <GuestOnlyRoute>
        <div className="min-h-screen bg-[#f8fbfe] text-[#071b38]">
          <AuthPage />
          <Modal />
        </div>
      </GuestOnlyRoute>
    );
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage />;
      case 'universities':
        return <UniversitiesPage />;
      case 'university-detail':
        return <UniversityDetailPage />;
      case 'majors':
        return <MajorsPage />;
      case 'scholarships':
        return <ScholarshipsPage />;
      case 'events':
        return <EventsPage />;
      case 'guidance':
        return (
          <ProtectedRoute page="guidance">
            <AiGuidancePage />
          </ProtectedRoute>
        );
      case 'favorites':
        return (
          <ProtectedRoute page="favorites">
            <FavoritesPage />
          </ProtectedRoute>
        );
      case 'admin':
        return (
          <ProtectedRoute page="admin">
            <AdminDashboardPage />
          </ProtectedRoute>
        );
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#f8fbfe] text-[#071b38]">
      {currentPage !== 'admin' && <Navigation />}
      <main className="flex-1 w-full">
        {renderPage()}
      </main>
      {currentPage !== 'admin' && <Footer />}
      <Modal />
    </div>
  );
}

export default function App() {
  return <><RequestProgress /><AppContent /></>;
}
