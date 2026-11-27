import React from 'react';
import { AppProvider, useApp } from './context/AppContext';

// Common Components
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import GlobalSearchModal from './components/common/GlobalSearchModal';
import NotificationDrawer from './components/common/NotificationDrawer';
import DatabaseSchemaModal from './components/common/DatabaseSchemaModal';
import CompareModal from './components/common/CompareModal';
import CompareDock from './components/common/CompareDock';
import StudentVerifyModal from './components/common/StudentVerifyModal';
import ChatModal from './components/chat/ChatModal';
import SplashScreen from './components/common/SplashScreen';

// Auth Components
import LoginPage from './components/auth/LoginPage';
import SignupPage from './components/auth/SignupPage';
import OnboardingModal from './components/auth/OnboardingModal';
import ForgotPasswordModal from './components/auth/ForgotPasswordModal';

// Home Page Components
import Hero from './components/home/Hero';
import FeaturedEquipment from './components/home/FeaturedEquipment';
import VerifiedTechnicians from './components/home/VerifiedTechnicians';
import HowItWorks from './components/home/HowItWorks';
import TrustSafety from './components/home/TrustSafety';
import CtaBanner from './components/home/CtaBanner';

// Marketplace & Flow Components
import RentMarketplace from './components/rent/RentMarketplace';
import EquipmentDetailsModal from './components/rent/EquipmentDetailsModal';
import RentalBookingModal from './components/rent/RentalBookingModal';
import ListEquipmentModal from './components/rent/ListEquipmentModal';

import RepairMarketplace from './components/repairs/RepairMarketplace';
import TechnicianProfileModal from './components/repairs/TechnicianProfileModal';
import RepairBookingModal from './components/repairs/RepairBookingModal';
import BecomeTechnicianModal from './components/repairs/BecomeTechnicianModal';
import BecomeSellerModal from './components/seller/BecomeSellerModal';

// Dashboards
import UserDashboard from './components/dashboard/UserDashboard';
import AdminDashboard from './components/admin/AdminDashboard';

function MainApp() {
  const { currentPage, currentUser, isMasterAdmin, authLoading } = useApp();
  const isAdminShell = currentPage === 'admin' && isMasterAdmin && !authLoading;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Animated Initial Brand Intro Splash */}
      <SplashScreen />

      {/* Sticky Navigation (hidden in dedicated SaaS Admin shell) */}
      {!isAdminShell && <Navbar />}

      {/* Main Page Content Router */}
      <main style={{ flex: 1 }}>
        {currentPage === 'home' && (
          <>
            <Hero />
            <FeaturedEquipment />
            <VerifiedTechnicians />
            <HowItWorks />
            <TrustSafety />
            <CtaBanner />
          </>
        )}

        {currentPage === 'rent' && <RentMarketplace />}
        {currentPage === 'repairs' && <RepairMarketplace />}

        {/* Auth Routes */}
        {currentPage === 'login' && <LoginPage />}
        {currentPage === 'signup' && <SignupPage />}
        {currentPage === 'onboarding' && <OnboardingModal />}

        {/* Protected Dashboard Route */}
        {currentPage === 'dashboard' && (
          authLoading ? (
            <div style={{ padding: '80px 20px', textAlign: 'center', color: '#525252' }}>Loading session...</div>
          ) : currentUser ? (
            <UserDashboard />
          ) : (
            <LoginPage />
          )
        )}

        {/* Protected Master Admin Route (/admin/dashboard) */}
        {currentPage === 'admin' && (
          authLoading ? (
            <div style={{ padding: '80px 20px', textAlign: 'center', color: '#525252' }}>Verifying Master Admin access...</div>
          ) : !currentUser ? (
            <LoginPage />
          ) : isMasterAdmin ? (
            <AdminDashboard />
          ) : (
            <UserDashboard />
          )
        )}
      </main>

      {/* Modals & Drawers */}
      <GlobalSearchModal />
      <NotificationDrawer />
      <DatabaseSchemaModal />
      <EquipmentDetailsModal />
      <RentalBookingModal />
      <ListEquipmentModal />
      <TechnicianProfileModal />
      <RepairBookingModal />
      <BecomeTechnicianModal />
      <BecomeSellerModal />
      <ForgotPasswordModal />
      <CompareModal />
      <ChatModal />
      <StudentVerifyModal />
      <CompareDock />

      {/* Footer (hidden on auth pages and dedicated SaaS Admin shell) */}
      {!isAdminShell && currentPage !== 'login' && currentPage !== 'signup' && currentPage !== 'onboarding' && (
        <Footer />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainApp />
    </AppProvider>
  );
}
