import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import styles from './Form.module.css';

const SignUpForm = ({ onSuccess }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const { register, loginWithGoogle } = useContext(AuthContext);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!email.toLowerCase().endsWith('@gmail.com')) {
      setError('Only genuine @gmail.com addresses are allowed.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    try {
      await register(name, email, password);
      // We don't call onSuccess() immediately, they need to verify
      setSuccessMsg('Registration successful! Please check your email to verify your account.');
    } catch (err) {
      setError(err.message || 'Failed to register. Email may already be in use.');
      console.error(err);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    try {
      await loginWithGoogle();
      onSuccess();
    } catch (err) {
      setError(err.message || 'Google Sign-In failed.');
    }
  };

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <h2>Create Account</h2>
      {error && <p className={styles.error}>{error}</p>}
      {successMsg && <p style={{ color: '#4caf50', textAlign: 'center' }}>{successMsg}</p>}

      {!successMsg && (
        <>
          <input
            type="text"
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className={styles.input}
          />
          <input
            type="email"
            placeholder="Email Address (@gmail.com only)"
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
          <button type="submit" className={styles.button}>Register</button>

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
        </>
      )}
    </form>
  );
};

export default SignUpForm;