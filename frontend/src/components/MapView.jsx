import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import axios from 'axios';

// Import Leaflet and MarkerCluster CSS directly
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import 'leaflet.markercluster';

// Import local components and styles
import styles from './MapView.module.css';
import Modal from './Modal';
import SOSButton from './SOSButton';
import ReportForm from './ReportForm';

// Main MapView Component
import { db } from '../services/firebase';
import { collection, query, onSnapshot, where } from 'firebase/firestore';

// Custom icons
const redFlagIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const greenPinIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Helper component for map markers
const Markers = ({ disasters, reports, safeMarkers, liveVolunteers, filters }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    const markerClusterGroup = L.markerClusterGroup();

    // Default Pulsing Icon for Natural Disasters
    const pulsingIcon = L.divIcon({
      className: styles.pulsingIcon,
      iconSize: [20, 20],
    });

    // Blue Pulsing Icon for Volunteers
    const bluePulsingIcon = L.divIcon({
      className: styles.bluePulsingIcon,
      iconSize: [16, 16],
      html: `<div style="width:100%; height:100%; background:#4285F4; border-radius:50%; box-shadow: 0 0 10px #4285F4, 0 0 20px #4285F4; animation: pulse 1.5s infinite;"></div>`
    });

    // Add API Disasters (always show for now, or group with incidents)
    if (filters.showIncidents && disasters && disasters.length > 0) {
      disasters.forEach(disaster => {
        const marker = L.marker([disaster.lat, disaster.lon], { icon: pulsingIcon });
        marker.bindPopup(`<b>${disaster.title}</b><br/>Category: ${disaster.category}`);
        markerClusterGroup.addLayer(marker);
      });
    }

    // Add Real-time User Reports (SOS)
    if (filters.showIncidents && reports && reports.length > 0) {
      reports.forEach(report => {
        // Report coordinates might be stored as [lng, lat]
        const lng = report.coordinates[0];
        const lat = report.coordinates[1];
        const marker = L.marker([lat, lng], { icon: redFlagIcon });

        // Build Popup with Google Maps direction link
        const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
        marker.bindPopup(`
          <div style="font-family: var(--font-main);">
            <h3 style="margin-top:0; color: #d32f2f;">🚨 ${report.reportType}</h3>
            <p>${report.description}</p>
            <p><strong>Status:</strong> ${report.status || 'New'}</p>
            <a href="${directionsUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block; padding: 5px 10px; background-color: #4285F4; color: white; text-decoration: none; border-radius: 4px; font-weight: bold;">
              Get Directions
            </a>
          </div>
        `);
        markerClusterGroup.addLayer(marker);
      });
    }

    // Add Real-time Safe Markers
    if (filters.showSafeZones && safeMarkers && safeMarkers.length > 0) {
      safeMarkers.forEach(safe => {
        const lng = safe.coordinates[0];
        const lat = safe.coordinates[1];
        const marker = L.marker([lat, lng], { icon: greenPinIcon });
        marker.bindPopup(`<b>✅ Marked Safe</b><br/>Civilian is safe at this location.`);
        markerClusterGroup.addLayer(marker);
      });
    }

    // Add Live Volunteer Locations
    if (filters.showVolunteers && liveVolunteers && liveVolunteers.length > 0) {
      liveVolunteers.forEach(v => {
        if (v.liveLocation) {
          const lng = v.liveLocation[0];
          const lat = v.liveLocation[1];
          const marker = L.marker([lat, lng], { icon: bluePulsingIcon });
          marker.bindPopup(`<b>🚑 Volunteer: ${v.name}</b><br/>Status: On Mission`);
          markerClusterGroup.addLayer(marker);
        }
      });
    }

    map.addLayer(markerClusterGroup);

    return () => {
      map.removeLayer(markerClusterGroup);
    };
  }, [disasters, reports, safeMarkers, liveVolunteers, map, filters]);

  return null;
};

const MapView = ({ onNavigateHome }) => {
  const [disasters, setDisasters] = useState([]);
  const [reports, setReports] = useState([]);
  const [safeMarkers, setSafeMarkers] = useState([]);
  const [liveVolunteers, setLiveVolunteers] = useState([]);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportCoords, setReportCoords] = useState(null);
  const [reportSuccess, setReportSuccess] = useState(false);

  // Custom Filters
  const [filters, setFilters] = useState({
    showIncidents: true,
    showSafeZones: true,
    showVolunteers: true
  });

  // Fetch disaster data (NASA API)
  useEffect(() => {
    const fetchDisasters = () => {
      axios.get('http://localhost:5000/api/disasters')
        .then(response => {
          const parsedEvents = response.data
            .filter(event => event.geometry && event.geometry.length > 0 && event.geometry[0].type === 'Point')
            .map(event => ({
              id: event.id,
              title: event.title,
              category: event.categories[0].title,
              lon: event.geometry[0].coordinates[0],
              lat: event.geometry[0].coordinates[1],
            }));
          setDisasters(parsedEvents);
        })
        .catch(error => console.warn("Error fetching NASA disaster data API (might be offline):", error));
    };
    fetchDisasters();
  }, []);

  // Fetch real-time reports from Firestore
  useEffect(() => {
    const reportsRef = collection(db, 'reports');
    const q = query(reportsRef);

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const liveReports = [];
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.status !== 'resolved') {
          liveReports.push({ id: docSnap.id, ...data });
        }
      });
      setReports(liveReports);
    });

    return () => unsubscribe();
  }, []);

  // Fetch safe markers from Firestore
  useEffect(() => {
    const safeRef = collection(db, 'safe_markers');

    // Cleanup old safe markers could be a future enhancement
    const unsubscribe = onSnapshot(safeRef, (querySnapshot) => {
      const markers = [];
      querySnapshot.forEach((docSnap) => {
        markers.push({ id: docSnap.id, ...docSnap.data() });
      });
      setSafeMarkers(markers);
    });

    return () => unsubscribe();
  }, []);

  // Fetch live deployed volunteers
  useEffect(() => {
    const volRef = collection(db, 'volunteers');
    const q = query(volRef, where('status', '==', 'On Mission'));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const vols = [];
      querySnapshot.forEach(docSnap => {
        vols.push({ id: docSnap.id, ...docSnap.data() });
      });
      setLiveVolunteers(vols);
    });
    return () => unsubscribe();
  }, []);

  // Handle Mark as Safe button click
  const handleSafeClick = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            import('firebase/firestore').then(({ addDoc, serverTimestamp }) => {
              addDoc(collection(db, 'safe_markers'), {
                coordinates: [position.coords.longitude, position.coords.latitude],
                createdAt: serverTimestamp()
              });
              alert('You have been marked as safe!');
            });
          } catch (err) {
            console.error('Failed to mark as safe', err);
            alert('Failed to mark safe.');
          }
        },
        () => alert('Could not get your location.')
      );
    } else {
      alert('Geolocation is not supported by this browser.');
    }
  };

  // Handle SOS button click
  const handleSOSClick = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setReportCoords({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
          setIsReportModalOpen(true);
          setReportSuccess(false); // Reset success state
        },
        () => {
          alert('Could not get your location. Please enable location services in your browser.');
        }
      );
    } else {
      alert('Geolocation is not supported by this browser.');
    }
  };

  // Handle successful report submission
  const handleReportSuccess = () => {
    setReportSuccess(true);
    // Keep modal open to show success message, then close
    setTimeout(() => {
      setIsReportModalOpen(false);
    }, 3000); // Close after 3 seconds
  };

  return (
    <div className={styles.mapWrapper}>
      <button className={styles.backButton} onClick={onNavigateHome}>
        &larr; Back to Home
      </button>

      {/* Map Filter Controls Overlay */}
      <div style={{ position: 'absolute', top: '80px', right: '20px', zIndex: 1000, backgroundColor: 'rgba(0,0,0,0.8)', padding: '15px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.2)', color: 'white' }}>
        <h4 style={{ margin: '0 0 10px 0', fontSize: '1rem', borderBottom: '1px solid rgba(255,255,255,0.2)', paddingBottom: '5px' }}>Map Filters</h4>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', cursor: 'pointer', fontSize: '0.9rem' }}>
          <input type="checkbox" checked={filters.showIncidents} onChange={() => setFilters(f => ({ ...f, showIncidents: !f.showIncidents }))} />
          🚨 Active Incidents
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', cursor: 'pointer', fontSize: '0.9rem' }}>
          <input type="checkbox" checked={filters.showSafeZones} onChange={() => setFilters(f => ({ ...f, showSafeZones: !f.showSafeZones }))} />
          ✅ Safe Markers
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.9rem' }}>
          <input type="checkbox" checked={filters.showVolunteers} onChange={() => setFilters(f => ({ ...f, showVolunteers: !f.showVolunteers }))} />
          🚑 Live Volunteers
        </label>
      </div>

      <div style={{ position: 'absolute', bottom: '110px', right: '20px', zIndex: 1000, display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <button onClick={handleSafeClick} className={styles.actionButton} style={{ padding: '15px 20px', borderRadius: '50px', background: '#34A853', color: '#fff', fontSize: '1rem', fontWeight: 'bold', boxShadow: '0 4px 6px rgba(0,0,0,0.3)', cursor: 'pointer', border: 'none' }}>
          ✅ Mark Safe
        </button>
      </div>
      <SOSButton onClick={handleSOSClick} />
      <MapContainer
        center={[20.5937, 78.9629]}
        zoom={5}
        className={styles.mapContainer}
        scrollWheelZoom={true}
      >
        <TileLayer
          url="https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
          attribution='&copy; <a href="https://www.google.com/maps">Google Maps</a>'
        />
        <Markers disasters={disasters} reports={reports} safeMarkers={safeMarkers} liveVolunteers={liveVolunteers} filters={filters} />
      </MapContainer>

      <Modal isOpen={isReportModalOpen} onClose={() => setIsReportModalOpen(false)}>
        {reportSuccess ? (
          <div className={styles.successMessage}>
            <h3>Report Submitted!</h3>
            <p>Thank you. Your report has been sent to the response team.</p>
          </div>
        ) : (
          <ReportForm
            coordinates={reportCoords}
            onSuccess={handleReportSuccess}
            onClose={() => setIsReportModalOpen(false)}
          />
        )}
      </Modal>
    </div>
  );
};

export default MapView;