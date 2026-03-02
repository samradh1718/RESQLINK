import React, { useState } from 'react';
import { db } from '../services/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import styles from './Form.module.css';

const ReportForm = ({ coordinates, onSuccess, onClose }) => {
  const [description, setDescription] = useState('');
  const [reportType, setReportType] = useState('SOS');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const reportData = {
        reportType,
        description,
        coordinates: [coordinates.lng, coordinates.lat],
        status: 'new', // Default status for SOS
        createdAt: serverTimestamp()
      };

      // Create new document in 'reports' collection
      await addDoc(collection(db, 'reports'), reportData);

      onSuccess();
    } catch (err) {
      setError('Failed to submit report. Please try again.');
      console.error('Error submitting report:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <h2>Submit Report</h2>
      <p className={styles.description}>
        Your location has been recorded. Please provide a brief description of the emergency.
      </p>
      {error && <p className={styles.error}>{error}</p>}

      <select
        value={reportType}
        onChange={(e) => setReportType(e.target.value)}
        className={styles.input}
      >
        <option value="SOS">SOS / Emergency</option>
        <option value="Infrastructure Damage">Infrastructure Damage</option>
        <option value="Stranded Civilians">Stranded Civilians</option>
        <option value="Other">Other</option>
      </select>

      <textarea
        placeholder="e.g., Building collapsed, people trapped."
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        required
        className={`${styles.input} ${styles.textarea}`}
        rows="4"
      />

      <button type="submit" className={styles.button} disabled={loading}>
        {loading ? 'Submitting...' : 'Submit Report'}
      </button>
    </form>
  );
};

export default ReportForm;
