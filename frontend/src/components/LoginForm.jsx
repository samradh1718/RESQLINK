import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import styles from './Form.module.css';

const LoginForm = ({ onSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const { login, loginWithGoogle, resetPassword } = useContext(AuthContext);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResetMessage('');
    try {
      await login(email, password);
      onSuccess?.(); // Close modal if provided
    } catch (err) {
      setError(err.message || 'Failed to log in. Please check your credentials.');
      console.error('Login error:', err);
    }
  };

  const handleResetPassword = async () => {
    setError('');
    setResetMessage('');
    if (!email) {
      setError('Please enter your email address above to reset your password.');
      return;
    }

    try {
      await resetPassword(email);
      setResetMessage('Password reset link sent! Check your inbox.');
    } catch (err) {
      setError(err.message || 'Failed to send reset link.');
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setResetMessage('');
    try {
      await loginWithGoogle();
      onSuccess?.();
    } catch (err) {
      setError(err.message || 'Google Sign-In failed.');
    }
  };

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <h2>Operator Login</h2>
      {error && <p className={styles.error}>{error}</p>}
      {resetMessage && <p style={{ color: '#4caf50', fontSize: '0.9rem', marginBottom: '10px' }}>{resetMessage}</p>}
      <input
        type="email"
        placeholder="Email Address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        className={styles.input}
      />
      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        className={styles.input}
      />
      <div style={{ width: '100%', textAlign: 'right', marginTop: '-5px', marginBottom: '15px' }}>
        <button
          type="button"
          onClick={handleResetPassword}
          style={{ background: 'none', border: 'none', color: 'var(--primary-color)', cursor: 'pointer', fontSize: '0.85rem' }}
        >
          Forgot Password?
        </button>
      </div>
      <button type="submit" className={styles.button}>Authenticate</button>

      <div style={{ display: 'flex', alignItems: 'center', margin: '10px 0' }}>
        <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.2)' }} />
        <span style={{ padding: '0 10px', fontSize: '0.9rem', color: '#a0a0a0' }}>OR</span>
        <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.2)' }} />
      </div>

      <button
        type="button"
        onClick={handleGoogleSignIn}
        className={styles.button}
        style={{ backgroundColor: '#fff', color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}
      >
        <img src="https://www.google.com/favicon.ico" alt="Google" style={{ width: '20px' }} />
        Sign in with Google
      </button>
    </form>
  );
};

export default LoginForm;
