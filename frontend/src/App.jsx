import React, { useRef, useState, useContext } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AuthProvider, AuthContext } from './context/AuthContext';

import Header from './components/Header';
import LandingPage from './components/LandingPage';
import MapView from './components/MapView';
import DashboardPage from './components/DashboardPage';
import AdminPage from './components/AdminPage';
import Footer from './components/Footer';
import Modal from './components/Modal';
import LoginForm from './components/LoginForm';
import SignUpForm from './components/SignUpForm';
import './App.css';

function AppContent() {
  const missionRef = useRef(null);
  const [modalView, setModalView] = useState(null);
  const [mainView, setMainView] = useState('landing');

  const { isAuthenticated, user } = useContext(AuthContext);

  const handleNavigateHome = () => setMainView('landing');
  const handleNavigateToMap = () => setMainView('map');
  const handleNavigateToDashboard = () => {
    if (isAuthenticated) {
      setMainView('dashboard');
    } else {
      setModalView('login');
    }
  };
  const handleNavigateToAdmin = () => {
    if (isAuthenticated && user?.role === 'admin') {
      setMainView('admin');
    }
  };

  const handleAuthSuccess = () => {
    setModalView(null);
    setMainView('dashboard');
  };

  const handleScrollTo = (ref) => {
    if (mainView !== 'landing') {
      setMainView('landing');
      setTimeout(() => {
        ref.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      ref.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const pageVariants = {
    initial: { opacity: 0 },
    in: { opacity: 1 },
    out: { opacity: 0 },
  };

  const pageTransition = {
    duration: 0.8,
  };

  const renderView = () => {
    switch (mainView) {
      case 'map':
        return <MapView onNavigateHome={handleNavigateHome} />;
      case 'dashboard':
        return isAuthenticated ? <DashboardPage /> : <LandingPage missionRef={missionRef} />;
      case 'admin':
        return isAuthenticated && user?.role === 'admin' ? <AdminPage /> : <LandingPage missionRef={missionRef} />;
      case 'landing':
      default:
        return <LandingPage missionRef={missionRef} />;
    }
  };

  return (
    <>
      <div className="app-container">
        <Header
          onScrollToMission={() => handleScrollTo(missionRef)}
          onLoginClick={() => setModalView('login')}
          onSignUpClick={() => setModalView('signup')}
          onNavigateToMap={handleNavigateToMap}
          onNavigateHome={handleNavigateHome}
          onNavigateToDashboard={handleNavigateToDashboard}
          onNavigateToAdmin={handleNavigateToAdmin}
        />

        <AnimatePresence mode="wait">
          <motion.div
            key={mainView}
            initial="initial"
            animate="in"
            exit="out"
            variants={pageVariants}
            transition={pageTransition}
            className={mainView === 'landing' ? '' : 'fullscreen-section'}
          >
            {renderView()}
          </motion.div>
        </AnimatePresence>
      </div>

      {mainView === 'landing' && <Footer />}

      <Modal isOpen={modalView !== null} onClose={() => setModalView(null)}>
        {modalView === 'login' && <LoginForm onSuccess={handleAuthSuccess} />}
        {modalView === 'signup' && <SignUpForm onSuccess={handleAuthSuccess} />}
      </Modal>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}