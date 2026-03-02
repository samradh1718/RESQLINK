import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import styles from './Header.module.css';

const Header = ({ onScrollToMission, onLoginClick, onSignUpClick, onNavigateToMap, onNavigateHome, onNavigateToDashboard, onNavigateToAdmin }) => {
  const { isAuthenticated, user, logout } = useContext(AuthContext);

  const handleLogout = () => {
    logout();
    onNavigateHome();
  };

  return (
    <header className={styles.header}>
      <h1 onClick={onNavigateHome} style={{ cursor: 'pointer' }}>ResQLink</h1>
      <nav>
        <a href="#" onClick={(e) => { e.preventDefault(); onNavigateToMap(); }}>Live Map</a>
        <a href="#" onClick={(e) => { e.preventDefault(); onScrollToMission(); }}>
          Mission
        </a>
        {isAuthenticated ? (
          <>
            <a href="#" onClick={(e) => { e.preventDefault(); onNavigateToDashboard(); }}>Dashboard</a>
            {user?.role === 'admin' && (
              <a href="#" onClick={(e) => { e.preventDefault(); onNavigateToAdmin(); }} className={styles.adminLink}>Admin Panel</a>
            )}
            <a href="#" onClick={handleLogout} className={styles.actionButton}>Logout</a>
          </>
        ) : (
          <>
            <a href="#" onClick={(e) => { e.preventDefault(); onLoginClick(); }} className={styles.actionButton}>
              Login
            </a>
            <a href="#" onClick={(e) => { e.preventDefault(); onSignUpClick(); }} className={styles.actionButton}>
              Sign Up
            </a>
          </>
        )}
      </nav>
    </header>
  );
};

export default Header;