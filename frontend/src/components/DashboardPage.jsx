import React, { useContext, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AuthContext } from '../context/AuthContext';
import Modal from './Modal';
import UpdateProfileForm from './UpdateProfileForm';
import ChatBox from './ChatBox';
import { db } from '../services/firebase';
import { collection, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import styles from './DashboardPage.module.css';

const DashboardPage = () => {
  const { user, volunteerProfile } = useContext(AuthContext);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [assignedMissions, setAssignedMissions] = useState([]);
  const [completedMissions, setCompletedMissions] = useState([]);
  const [openChatId, setOpenChatId] = useState(null);

  useEffect(() => {
    if (!user || user.role !== 'volunteer') return;

    const reportsRef = collection(db, 'reports');
    // Fetch reports assigned to this specific volunteer
    const q = query(reportsRef, where('volunteerId', '==', user.uid));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const missions = [];
      const completed = [];
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        if (data.status !== 'resolved') {
          missions.push({ id: docSnap.id, ...data });
        } else {
          completed.push({ id: docSnap.id, ...data });
        }
      });
      setAssignedMissions(missions);
      setCompletedMissions(completed);
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    let watchId;
    if (volunteerProfile?.status === 'On Mission') {
      if (navigator.geolocation) {
        watchId = navigator.geolocation.watchPosition(
          async (position) => {
            try {
              const volRef = doc(db, 'volunteers', user.uid);
              await updateDoc(volRef, {
                liveLocation: [position.coords.longitude, position.coords.latitude]
              });
            } catch (err) {
              console.error("Failed to update live location", err);
            }
          },
          (error) => console.error("Geolocation watch error", error),
          { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 }
        );
      }
    }

    return () => {
      if (watchId) navigator.geolocation.clearWatch(watchId);
    };
  }, [volunteerProfile?.status, user?.uid]);

  const handleMissionAccomplished = async (reportId) => {
    try {
      // 1. Mark report as resolved
      const reportRef = doc(db, 'reports', reportId);
      await updateDoc(reportRef, { status: 'resolved' });

      // 2. Mark volunteer as Available again
      const volunteerRef = doc(db, 'volunteers', user.uid);
      await updateDoc(volunteerRef, { status: 'Available' });
    } catch (err) {
      console.error("Error marking mission accomplished:", err);
      alert("Failed to update mission status. Please try again.");
    }
  };

  const containerVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.2 } } };
  const itemVariants = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5 } } };

  return (
    <>
      <div className={styles.dashboardContainer}>
        <motion.div
          className={styles.dashboardGrid}
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Welcome Card */}
          <motion.div variants={itemVariants} className={`${styles.card} ${styles.welcomeCard}`}>
            <h2>Welcome, {user?.name}</h2>
            <p>This is your operational command center.</p>
          </motion.div>

          {/* Profile Status */}
          <motion.div variants={itemVariants} className={styles.card}>
            <h3>Profile Status</h3>
            <div className={styles.infoRow}><span>Email:</span><span>{user?.email}</span></div>
            <div className={styles.infoRow}>
              <span>Role:</span>
              <span className={styles.role}>
                {user?.role === 'admin' ? 'Administrator' :
                  user?.role === 'volunteer' ? 'Volunteer (Verified)' :
                    (volunteerProfile && !volunteerProfile.isVerified) ? 'Pending Volunteer' :
                      'Role Not Assigned'}
              </span>
            </div>
            <div className={styles.infoRow}><span>User ID:</span><span className={styles.userId}>{user?.uid || user?.id || 'N/A'}</span></div>
          </motion.div>

          {/* Volunteer Status */}
          <motion.div variants={itemVariants} className={styles.card}>
            <h3>Volunteer Status</h3>
            {volunteerProfile ? (
              <>
                <div className={styles.infoRow}><span>Skills:</span><span>{Array.isArray(volunteerProfile.skills) ? volunteerProfile.skills.join(', ') : volunteerProfile.skills}</span></div>
                <div className={styles.infoRow}><span>Verification:</span>
                  <span className={volunteerProfile.isVerified ? styles.statusAvailable : styles.statusPending}>
                    {volunteerProfile.isVerified ? 'Verified' : 'Pending Approval'}
                  </span>
                </div>
                <div className={styles.infoRow}><span>Availability:</span><span className={styles.statusAvailable}>{volunteerProfile.status || 'Available'}</span></div>
                <button className={styles.actionButton} onClick={() => setIsUpdateModalOpen(true)} style={{ marginTop: '10px', padding: '5px 10px', fontSize: '0.8rem' }}>Update Roles</button>
              </>
            ) : (
              <button className={styles.actionButton} onClick={() => setIsUpdateModalOpen(true)}>Become a Volunteer</button>
            )}
          </motion.div>

          {/* Active Missions (Only show if volunteer) */}
          {user?.role === 'volunteer' && (
            <motion.div variants={itemVariants} className={`${styles.card} ${styles.missionsCard}`}>
              <h3>🚀 Assigned Missions</h3>
              {assignedMissions.length > 0 ? (
                <ul style={{ listStyleType: 'none', padding: 0 }}>
                  {assignedMissions.map(m => (
                    <li key={m.id} style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.05)',
                      padding: '10px',
                      borderRadius: '8px',
                      marginBottom: '10px'
                    }}>
                      <strong style={{ color: '#d32f2f' }}>{m.reportType}</strong>
                      <p style={{ margin: '5px 0' }}>{m.description}</p>
                      <small style={{ color: 'var(--blue-light)' }}>
                        Status: {m.status.toUpperCase()}
                      </small>
                      <br />
                      <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${m.coordinates[1]},${m.coordinates[0]}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.actionButton}
                          style={{ padding: '5px 10px', fontSize: '0.8rem', background: '#4285F4' }}
                        >
                          Navigate to Mission
                        </a>
                        <button
                          onClick={() => handleMissionAccomplished(m.id)}
                          className={styles.actionButton}
                          style={{ padding: '5px 10px', fontSize: '0.8rem', background: '#34A853', color: '#fff' }}
                        >
                          ✔ Mission Accomplished
                        </button>
                      </div>
                      <div style={{ marginTop: '15px' }}>
                        <h4 style={{ margin: '0 0 10px 0', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '5px' }}>Live Mission Chat</h4>
                        <ChatBox reportId={m.id} />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.noMissions}>No active missions assigned to you.</p>
              )}
            </motion.div>
          )}

          {/* Completed Missions */}
          {user?.role === 'volunteer' && completedMissions.length > 0 && (
            <motion.div variants={itemVariants} className={`${styles.card} ${styles.missionsCard}`}>
              <h3>✅ Completed Missions</h3>
              <ul style={{ listStyleType: 'none', padding: 0 }}>
                {completedMissions.map(m => (
                  <li key={m.id} style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    padding: '10px',
                    borderRadius: '8px',
                    marginBottom: '15px',
                    borderLeft: '4px solid #4caf50'
                  }}>
                    <strong style={{ color: '#4caf50' }}>{m.reportType}</strong>
                    <p style={{ margin: '5px 0' }}>{m.description}</p>
                    <small style={{ color: '#aaa' }}>Resolved</small>

                    <div style={{ marginTop: '10px' }}>
                      <button
                        onClick={() => setOpenChatId(openChatId === m.id ? null : m.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#4caf50',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '5px 0',
                          fontSize: '0.9rem',
                          fontWeight: 'bold'
                        }}
                      >
                        {openChatId === m.id ? '▼ Hide Message History' : '▶ See Message History'}
                      </button>

                      {openChatId === m.id && (
                        <div style={{ marginTop: '10px', animation: 'fadeIn 0.3s ease' }}>
                          <ChatBox reportId={m.id} isReadOnly={true} />
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}

        </motion.div>
      </div>

      <Modal isOpen={isUpdateModalOpen} onClose={() => setIsUpdateModalOpen(false)}>
        <UpdateProfileForm onSuccess={() => setIsUpdateModalOpen(false)} />
      </Modal>
    </>
  );
};

export default DashboardPage;
