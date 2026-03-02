import React, { useState, useEffect } from 'react';
import { db } from '../services/firebase';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';
import styles from './DispatchModal.module.css';

const DispatchModal = ({ reportId, onSuccess, onClose }) => {
  const [volunteers, setVolunteers] = useState([]);
  const [selectedVolunteer, setSelectedVolunteer] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Fetch verified volunteers when the modal is opened
  useEffect(() => {
    const fetchVerifiedVolunteers = async () => {
      try {
        setLoading(true);
        setError('');

        // 1. Fetch all users who are currently designated as volunteers
        const usersRef = collection(db, 'users');
        const userQuery = query(usersRef, where('role', '==', 'volunteer'));
        const userSnapshot = await getDocs(userQuery);

        // 2. Fetch the volunteer availability data
        const volsRef = collection(db, 'volunteers');
        const volsSnapshot = await getDocs(volsRef);
        const volsMap = {};
        volsSnapshot.forEach(doc => { volsMap[doc.id] = doc.data() });

        const availableVolunteers = [];
        userSnapshot.forEach((docSnap) => {
          const userData = docSnap.data();
          const vData = volsMap[docSnap.id] || {};

          // If they aren't explicitly on a mission, they are available to dispatch
          if (vData.status !== 'On Mission') {
            availableVolunteers.push({
              id: docSnap.id,
              name: userData.name,
              skills: vData.skills
            });
          }
        });

        setVolunteers(availableVolunteers);
      } catch (err) {
        console.error("Failed to fetch verified volunteers.", err);
        setError('Could not load volunteers. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchVerifiedVolunteers();
  }, []);

  // Handle the form submission to assign the mission
  const handleAssignMission = async (e) => {
    e.preventDefault();
    if (!selectedVolunteer) {
      setError('Please select a volunteer to assign.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const reportRef = doc(db, 'reports', reportId);
      await updateDoc(reportRef, {
        volunteerId: selectedVolunteer,
        status: 'dispatched'
      });

      // Update volunteer status to On Mission
      const volunteerRef = doc(db, 'volunteers', selectedVolunteer);
      await updateDoc(volunteerRef, {
        status: 'On Mission'
      });

      onSuccess(); // Callback to refresh the incident list and close the modal
    } catch (err) {
      console.error('Failed to assign mission.', err);
      setError('An error occurred while assigning the mission.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.modalContent}>
      <button onClick={onClose} className={styles.closeButton}>&times;</button>
      <h2 className={styles.title}>Dispatch Volunteer</h2>
      <p className={styles.subtitle}>Select an available and verified volunteer to assign to this incident.</p>

      <form onSubmit={handleAssignMission}>
        <div className={styles.formGroup}>
          {loading ? (
            <p>Loading volunteers...</p>
          ) : (
            <select
              className={styles.selectInput}
              value={selectedVolunteer}
              onChange={(e) => setSelectedVolunteer(e.target.value)}
              disabled={volunteers.length === 0}
            >
              <option value="">-- Select a Volunteer --</option>
              {volunteers.map(v => (
                <option key={v.id} value={v.id}>
                  {v.name} — {v.skills && v.skills.length > 0 ? v.skills[0] : 'No Role Assigned'}
                </option>
              ))}
            </select>
          )}
        </div>

        {error && <p className={styles.errorText}>{error}</p>}

        <button
          type="submit"
          className={styles.assignButton}
          disabled={loading || submitting || volunteers.length === 0}
        >
          {submitting ? 'Assigning...' : 'Assign Mission'}
        </button>
      </form>
    </div>
  );
};

export default DispatchModal;
