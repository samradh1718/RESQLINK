import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import styles from './Form.module.css';

const ROLES = [
  "Medical Responder",
  "Supply Distributor",
  "Search & Rescue",
  "Transport Driver",
  "Shelter Coordinator",
  "Logistics Support"
];

const UpdateProfileForm = ({ onSuccess }) => {
  const { createVolunteerProfile, volunteerProfile } = useContext(AuthContext);

  // Pre-fill if existing volunteer, else empty
  const [selectedRoles, setSelectedRoles] = useState(
    volunteerProfile?.skills ? (Array.isArray(volunteerProfile.skills) ? volunteerProfile.skills : [volunteerProfile.skills]) : []
  );

  const [error, setError] = useState('');

  const handleRoleToggle = (role) => {
    setSelectedRoles(prev =>
      prev.includes(role)
        ? prev.filter(r => r !== role)
        : [...prev, role]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (selectedRoles.length === 0) {
      setError('Please select at least one volunteer role.');
      return;
    }

    try {
      await createVolunteerProfile(selectedRoles);
      onSuccess(); // Close modal on success
    } catch (err) {
      setError('Failed to update profile. Please try again.');
      console.error(err);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <h2>{volunteerProfile ? 'Update Volunteer Roles' : 'Become a Volunteer'}</h2>
      <p className={styles.description}>
        Select all operational roles you are equipped to handle.
      </p>
      {error && <p className={styles.error}>{error}</p>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '15px', marginBottom: '20px', textAlign: 'left' }}>
        {ROLES.map(role => (
          <label key={role} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', color: 'var(--text-color)' }}>
            <input
              type="checkbox"
              checked={selectedRoles.includes(role)}
              onChange={() => handleRoleToggle(role)}
              style={{ width: '18px', height: '18px', cursor: 'pointer' }}
            />
            {role}
          </label>
        ))}
      </div>

      <button type="submit" className={styles.button}>
        {volunteerProfile ? 'Update Roles' : 'Submit Application'}
      </button>
    </form>
  );
};

export default UpdateProfileForm;