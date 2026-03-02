import React, { useState, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import styles from './AdminPage.module.css';
import Modal from './Modal';
import DispatchModal from './DispatchModal';
import ChatBox from './ChatBox';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

// --- Users & Volunteers Tab Component ---
import { db } from '../services/firebase';
import { collection, query, where, getDocs, doc, updateDoc, onSnapshot, setDoc } from 'firebase/firestore';

const VolunteersPanel = () => {
  const [usersList, setUsersList] = useState([]);
  const [volunteersData, setVolunteersData] = useState({});
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('All Volunteers');

  const PREDEFINED_ROLES = [
    "Medical Responder",
    "Supply Distributor",
    "Search & Rescue",
    "Transport Driver",
    "Shelter Coordinator",
    "Logistics Support"
  ];

  useEffect(() => {
    const usersRef = collection(db, 'users');
    const unsubscribeUsers = onSnapshot(usersRef, (snapshot) => {
      const data = [];
      snapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() });
      });
      setUsersList(data);
      setLoading(false);
    });

    const vRef = collection(db, 'volunteers');
    const unsubscribeVols = onSnapshot(vRef, (snapshot) => {
      const vMap = {};
      snapshot.forEach(doc => { vMap[doc.id] = doc.data(); });
      setVolunteersData(vMap);
    });

    return () => {
      unsubscribeUsers();
      unsubscribeVols();
    };
  }, []);

  const handleMakeVolunteer = async (profileId) => {
    try {
      const userRef = doc(db, 'users', profileId);
      await updateDoc(userRef, { role: 'volunteer' });

      // Also ensure standard volunteer record is marked true if it exists
      const volunteerRef = doc(db, 'volunteers', profileId);
      await setDoc(volunteerRef, { isVerified: true }, { merge: true });
    } catch (err) {
      console.error('Failed to update role.', err);
    }
  };

  const handleRevokeVolunteer = async (profileId) => {
    try {
      const userRef = doc(db, 'users', profileId);
      await updateDoc(userRef, { role: 'user' });

      const volunteerRef = doc(db, 'volunteers', profileId);
      await setDoc(volunteerRef, { isVerified: false }, { merge: true });
    } catch (err) {
      console.error('Failed to revoke role.', err);
    }
  };

  if (loading) return <p>Loading users...</p>;

  // Filter Logic
  const filteredUsers = usersList.filter(user => {
    if (roleFilter === 'All System Users') return true;
    if (roleFilter === 'Administrators') return user.role === 'admin';
    if (roleFilter === 'Standard Users (Not Verified)') return !user.role || user.role === 'user';

    // Everything below this line applies only to verified volunteers
    if (user.role !== 'volunteer') return false;
    if (roleFilter === 'All Volunteers') return true;

    // Specific predefined operational role matching (Multi-role support)
    const vData = volunteersData[user.id] || {};
    const skills = vData.skills || [];

    if (roleFilter === 'Unassigned Role') {
      return skills.length === 0;
    }

    return skills.includes(roleFilter);
  });

  const renderRolesTable = (title, users) => {
    if (users.length === 0) return null; // Don't show empty tables for the "All Volunteers" view

    return (
      <div key={title} style={{ marginBottom: '30px' }}>
        <h4 style={{ color: 'var(--primary-color)', borderBottom: '1px solid #444', paddingBottom: '5px', marginBottom: '15px' }}>{title}</h4>
        <div style={{ overflowX: 'auto' }}>
          <table className={styles.userTable}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>System Level</th>
                <th>Operational Roles</th>
                <th>Availability</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => {
                const vData = volunteersData[user.id] || {};
                const isVol = user.role === 'volunteer';
                return (
                  <motion.tr key={user.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td><span className={`${styles.tag} ${user.role === 'admin' ? styles.adminText : ''}`}>{user.role || 'user'}</span></td>
                    <td>
                      {isVol ? (
                        <span style={{ fontStyle: 'italic', color: '#aaa' }}>
                          {vData.skills && vData.skills.length > 0 ? vData.skills.join(', ') : 'Unassigned'}
                        </span>
                      ) : ('-')}
                    </td>
                    <td>
                      {isVol ? (
                        <span style={{ fontWeight: 'bold', color: vData.status === 'On Mission' ? '#d32f2f' : '#4caf50' }}>
                          {vData.status === 'On Mission' ? 'On Mission' : 'Available'}
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td>
                      {(!user.role || user.role === 'user') && (
                        <button className={styles.verifyButton} onClick={() => handleMakeVolunteer(user.id)}>
                          Approve Volunteer
                        </button>
                      )}
                      {user.role === 'volunteer' && (
                        <button className={styles.dispatchButton} onClick={() => handleRevokeVolunteer(user.id)}>
                          Revoke Volunteer
                        </button>
                      )}
                      {user.role === 'admin' && (
                        <span style={{ color: 'gray', fontStyle: 'italic' }}>Administrator</span>
                      )}
                    </td>
                  </motion.tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div>
      <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ margin: 0 }}>User & Volunteer Matrix</h3>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          style={{ padding: '8px', borderRadius: '4px', backgroundColor: '#333', color: 'white', border: '1px solid #555' }}
        >
          <option value="All Volunteers">View: All Volunteers</option>
          <optgroup label="Operational Roles">
            {PREDEFINED_ROLES.map(role => (
              <option key={role} value={role}>{role}</option>
            ))}
            <option value="Unassigned Role">Legacy/Unassigned</option>
          </optgroup>
          <optgroup label="System Users">
            <option value="All System Users">All System Users</option>
            <option value="Standard Users (Not Verified)">Awaiting Verification (Standard Users)</option>
            <option value="Administrators">Administrators</option>
          </optgroup>
        </select>
      </div>

      {filteredUsers.length === 0 ? (
        <p className={styles.noApplications}>No users found matching this filter.</p>
      ) : (
        <>
          {roleFilter === 'All Volunteers' ? (
            <>
              {PREDEFINED_ROLES.map(role => {
                const roleUsers = filteredUsers.filter(u => {
                  const s = volunteersData[u.id]?.skills || [];
                  return s.includes(role);
                });
                return renderRolesTable(role, roleUsers);
              })}

              {/* Unassigned / Legacy Volunteers Header Table */}
              {renderRolesTable('Unassigned / Legacy Roles', filteredUsers.filter(u => {
                const s = volunteersData[u.id]?.skills || [];
                return s.length === 0;
              }))}
            </>
          ) : (
            // Render standard single table for specific filters
            renderRolesTable(roleFilter, filteredUsers)
          )}
        </>
      )}
    </div>
  );
};

// --- Incidents Tab Component ---
const IncidentsPanel = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dispatchModalOpen, setDispatchModalOpen] = useState(false);
  const [selectedReportId, setSelectedReportId] = useState(null);

  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [selectedChatReportId, setSelectedChatReportId] = useState(null);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const reportsRef = collection(db, 'reports');
      // In a real app we might order by createdAt desc here
      const snapshot = await getDocs(reportsRef);
      const data = [];
      snapshot.forEach(doc => {
        data.push({ id: doc.id, ...doc.data() });
      });
      setReports(data);
    } catch (err) {
      console.error("Failed to fetch reports from Firestore.", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleDispatchClick = (reportId) => {
    setSelectedReportId(reportId);
    setDispatchModalOpen(true);
  };

  const handleChatClick = (reportId) => {
    setSelectedChatReportId(reportId);
    setChatModalOpen(true);
  };

  const handleDispatchSuccess = async () => {
    setDispatchModalOpen(false);

    // Optimistic UI update or re-fetch (we will do a quick re-fetch for safety)
    try {
      if (selectedReportId) {
        const reportRef = doc(db, 'reports', selectedReportId);
        await updateDoc(reportRef, { status: 'dispatched' });
      }
    } catch (err) {
      console.error('Failed to update dispatch status', err);
    }

    fetchReports();
  };

  if (loading) return <p>Loading live incidents...</p>;

  return (
    <>
      {reports.length === 0 ? (
        <p className={styles.noApplications}>No active incident reports.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className={styles.userTable}>
            <thead>
              <tr>
                <th>Type</th>
                <th>Description</th>
                <th>Location</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {reports.map(report => (
                <motion.tr key={report.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <td><span className={`${styles.tag} ${styles[report.reportType?.replace(/\s+/g, '') || 'SOS']}`}>{report.reportType}</span></td>
                  <td>{report.description}</td>
                  <td>{report.coordinates ? `[${report.coordinates[1].toFixed(4)}, ${report.coordinates[0].toFixed(4)}]` : 'N/A'}</td>
                  <td><span className={`${styles.tag} ${styles[report.status || 'new']}`}>{report.status || 'new'}</span></td>
                  <td>
                    {/* ROBUST FIX: Check status in a case-insensitive way */}
                    {(!report.status || report.status.toLowerCase() === 'new') && (
                      <button
                        className={styles.dispatchButton}
                        onClick={() => handleDispatchClick(report.id)}
                      >
                        Dispatch
                      </button>
                    )}
                    {report.status && report.status.toLowerCase() === 'dispatched' && (
                      <button
                        className={styles.verifyButton}
                        onClick={() => handleChatClick(report.id)}
                      >
                        Chat
                      </button>
                    )}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal isOpen={dispatchModalOpen} onClose={() => setDispatchModalOpen(false)}>
        <DispatchModal
          reportId={selectedReportId}
          onSuccess={handleDispatchSuccess}
          onClose={() => setDispatchModalOpen(false)}
        />
      </Modal>

      <Modal isOpen={chatModalOpen} onClose={() => setChatModalOpen(false)}>
        <div style={{ backgroundColor: '#1e1e2d', padding: '20px', borderRadius: '8px', minWidth: '400px' }}>
          <h3 style={{ marginTop: 0, marginBottom: '15px' }}>Mission Chat</h3>
          {selectedChatReportId && <ChatBox reportId={selectedChatReportId} />}
        </div>
      </Modal>
    </>
  );
};

// --- Analytics Tab Component ---
const AnalyticsPanel = () => {
  const [reportsCount, setReportsCount] = useState({ byType: [], byStatus: [] });
  const [loading, setLoading] = useState(true);
  const COLORS = ['#e53935', '#ff9800', '#2196f3', '#4caf50', '#9e9e9e', '#fdd835'];

  useEffect(() => {
    const reportsRef = collection(db, 'reports');
    const unsubscribe = onSnapshot(reportsRef, (snapshot) => {
      const typeMap = {};
      const statusMap = { 'new': 0, 'dispatched': 0, 'resolved': 0 };

      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        // Type grouping
        const type = data.reportType || 'Other';
        typeMap[type] = (typeMap[type] || 0) + 1;

        // Status grouping
        const status = (data.status || 'new').toLowerCase();
        statusMap[status] = (statusMap[status] || 0) + 1;
      });

      const byType = Object.keys(typeMap).map(key => ({ name: key, value: typeMap[key] }));
      const byStatus = Object.keys(statusMap).map(key => ({ name: key.toUpperCase(), IncidentCount: statusMap[key] }));

      setReportsCount({ byType, byStatus });
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) return <p>Loading analytics...</p>;

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem', justifyContent: 'center', marginTop: '1rem' }}>

      {/* Incident Types Pie Chart */}
      <div style={{ flex: '1 1 400px', backgroundColor: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)' }}>
        <h3 style={{ textAlign: 'center', color: 'var(--primary-color)' }}>Incidents by Type</h3>
        <div style={{ width: '100%', height: 300 }}>
          <ResponsiveContainer>
            <PieChart>
              <Pie
                data={reportsCount.byType}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {reportsCount.byType.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#1e1e2d', border: 'none' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Incident Status Bar Chart */}
      <div style={{ flex: '1 1 400px', backgroundColor: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)' }}>
        <h3 style={{ textAlign: 'center', color: 'var(--primary-color)' }}>Current Operational Status</h3>
        <div style={{ width: '100%', height: 300 }}>
          <ResponsiveContainer>
            <BarChart data={reportsCount.byStatus} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="name" stroke="#a0a0a0" />
              <YAxis allowDecimals={false} stroke="#a0a0a0" />
              <Tooltip contentStyle={{ backgroundColor: '#1e1e2d', border: 'none' }} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
              <Legend />
              <Bar dataKey="IncidentCount" fill="var(--primary-color)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
};

// --- Assignments Tab Component ---
const AssignmentsPanel = () => {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let usersData = {};
    const fetchUsersAndListenReports = async () => {
      try {
        const usersSnap = await getDocs(collection(db, 'users'));
        usersSnap.forEach(doc => {
          usersData[doc.id] = doc.data().name || 'Unknown User';
        });

        const unsubscribe = onSnapshot(collection(db, 'reports'), (reportsSnap) => {
          const assignedReports = [];
          reportsSnap.forEach(doc => {
            const data = doc.data();
            if (data.volunteerId) {
              assignedReports.push({
                id: doc.id,
                ...data,
                volunteerName: usersData[data.volunteerId] || 'Unknown Volunteer',
              });
            }
          });
          setAssignments(assignedReports);
          setLoading(false);
        });
        return unsubscribe;
      } catch (err) {
        console.error("Failed to fetch assignments data.", err);
        setLoading(false);
      }
    };

    let unsubReports;
    fetchUsersAndListenReports().then(unsub => { unsubReports = unsub; });

    return () => {
      if (unsubReports) unsubReports();
    };
  }, []);

  if (loading) return <p>Loading assignments...</p>;

  return (
    <div>
      <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ margin: 0 }}>Volunteer Assignments</h3>
      </div>
      {assignments.length === 0 ? (
        <p className={styles.noApplications}>No missions have been assigned to volunteers yet.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className={styles.userTable}>
            <thead>
              <tr>
                <th>Mission Type</th>
                <th>Description</th>
                <th>Assigned Volunteer</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map(a => (
                <motion.tr key={a.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <td><span className={`${styles.tag} ${styles[a.reportType?.replace(/\s+/g, '') || 'SOS']}`}>{a.reportType}</span></td>
                  <td>{a.description}</td>
                  <td style={{ fontWeight: 'bold' }}>{a.volunteerName !== 'Unknown Volunteer' ? a.volunteerName : (a.volunteerName + ' (' + a.volunteerId + ')')}</td>
                  <td><span className={`${styles.tag} ${styles[a.status || 'new']}`}>{a.status || 'new'}</span></td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// --- Main AdminPage Component ---
const AdminPage = () => {
  const [activeTab, setActiveTab] = useState('volunteers');

  return (
    <div className={styles.adminContainer}>
      <motion.div
        className={styles.contentBox}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className={styles.title}>Admin Command Center</h1>

        <div className={styles.tabContainer}>
          <button
            className={`${styles.tabButton} ${activeTab === 'volunteers' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('volunteers')}
          >
            Volunteer Verification
          </button>
          <button
            className={`${styles.tabButton} ${activeTab === 'incidents' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('incidents')}
          >
            Live Incidents
          </button>
          <button
            className={`${styles.tabButton} ${activeTab === 'assignments' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('assignments')}
          >
            Assignments
          </button>
          <button
            className={`${styles.tabButton} ${activeTab === 'analytics' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('analytics')}
          >
            Analytics Dashboard
          </button>
        </div>

        <div className={styles.tabContent}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              {activeTab === 'volunteers' && <VolunteersPanel />}
              {activeTab === 'incidents' && <IncidentsPanel />}
              {activeTab === 'assignments' && <AssignmentsPanel />}
              {activeTab === 'analytics' && <AnalyticsPanel />}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
};

export default AdminPage;