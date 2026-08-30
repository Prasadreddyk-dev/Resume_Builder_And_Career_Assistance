import React, { useState } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ResumeProvider } from './context/ResumeContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { BuilderPage } from './pages/BuilderPage';
import { SkeletonCard } from './components/Skeleton';

const MainApp: React.FC = () => {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-6">
        <div className="w-full max-w-md space-y-4">
          <SkeletonCard />
        </div>
      </div>
    );
  }

  // Routing logic & Protected pages
  const isProtected = activeTab === 'dashboard' || activeTab === 'builder' || activeTab === 'profile';

  // If user is not authenticated and trying to access a protected tab, render LoginPage
  if (!user && isProtected) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between transition-colors">
        <Navbar activeTab="login" setActiveTab={setActiveTab} />
        <main className="flex-grow">
          <LoginPage setActiveTab={setActiveTab} />
        </main>
        <Footer />
      </div>
    );
  }

  // Render current tab based on activeTab
  const renderContent = () => {
    switch (activeTab) {
      case 'landing':
        return <LandingPage setActiveTab={setActiveTab} />;
      case 'login':
        return <LoginPage setActiveTab={setActiveTab} />;
      case 'register':
        return <RegisterPage setActiveTab={setActiveTab} />;
      case 'forgot-password':
        return <ForgotPasswordPage setActiveTab={setActiveTab} />;
      case 'profile':
        return <ProfilePage />;
      case 'builder':
        return <BuilderPage setActiveTab={setActiveTab} />;
      case 'dashboard':
      default:
        return <DashboardPage setActiveTab={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between transition-colors">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="flex-grow w-full">{renderContent()}</main>
      <Footer />
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <ResumeProvider>
            <MainApp />
          </ResumeProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
