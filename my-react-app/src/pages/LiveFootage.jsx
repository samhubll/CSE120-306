import React, { useState } from 'react';

const CAMERAS = [                 
  { id: 0, label: "Camera 1", stream: "/api/camera/0/video" },
  { id: 1, label: "Camera 2", stream: "/api/camera/1/video" },
  { id: 2, label: "Camera 3", stream: "/api/camera/2/video" },
  { id: 3, label: "Camera 4", stream: "/api/camera/3/video" },
  { id: 4, label: "Camera 5", stream: "/api/camera/4/video" },
  { id: 5, label: "Camera 6", stream: "/api/camera/5/video" },
];

function CameraFeed({ label, stream, colors, onStatusChange }) {
  const [isOffline, setIsOffline] = useState(false);

  const handleError = (e) => {
    e.target.style.display = "none";
    setIsOffline(true);
    onStatusChange(label, false); // Notify parent this feed is down
  };

  return (
    <div className="camera-feed" style={{
      backgroundColor: colors.cardBg,
      borderRadius: '16px',
      overflow: 'hidden',
      border: `1px solid ${colors.grid}`,
      transition: '0.3s'
    }}>
      <div className="camera-feed__header" style={{
        padding: '12px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        borderBottom: `1px solid ${colors.grid}`
      }}>
        {/* Dot is Green if active, Red if offline */}
        <span style={{
          width: '8px',
          height: '8px',
          backgroundColor: isOffline ? '#ef4444' : '#10b981',
          borderRadius: '50%',
          boxShadow: isOffline ? '0 0 8px #ef4444' : '0 0 8px #10b981',
          animation: 'pulse 2s infinite ease-in-out'
        }} />
        <span style={{
          color: colors.text,
          fontSize: '0.85rem',
          fontWeight: 'bold',
          letterSpacing: '0.5px'
        }}>
          {label.toUpperCase()}
        </span>
      </div>

      <div style={{
        aspectRatio: '16/9',
        backgroundColor: '#000',
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <video
          src={stream}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          autoPlay
          loop
          muted
          onError={handleError}
        />
        {isOffline && (
          <div style={{
            color: '#ef4444',
            fontSize: '0.75rem',
            fontWeight: '900',
            letterSpacing: '1px'
          }}>
            FEED UNAVAILABLE
          </div>
        )}
      </div>
    </div>
  );
}

export default function LiveFootage({ darkMode }) {
  // Track which cameras are actually active
  const [activeFeeds, setActiveFeeds] = useState(
    CAMERAS.reduce((acc, cam) => ({ ...acc, [cam.label]: true }), {})
  );

  const handleStatusChange = (label, status) => {
    setActiveFeeds(prev => ({ ...prev, [label]: status }));
  };

  const activeCount = Object.values(activeFeeds).filter(Boolean).length;

  const colors = {
    pageBg: darkMode ? '#0f172a' : '#f8fafc',
    cardBg: darkMode ? '#1e293b' : '#ffffff',
    text: darkMode ? '#f8fafc' : '#1e293b',
    subText: darkMode ? '#94a3b8' : '#64748b',
    grid: darkMode ? '#334155' : '#e2e8f0',
    accent: '#6366f1',
  };

  return (
    <div className="page" style={{ 
      padding: "20px", 
      minHeight: "100vh", 
      backgroundColor: colors.pageBg,
      boxSizing: 'border-box'
    }}>
      <style>{`
        .camera-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
          gap: 20px;
        }

        @keyframes pulse {
          0% { opacity: 1; }
          50% { opacity: 0.5; }
          100% { opacity: 1; }
        }

        .camera-feed:hover {
          border-color: ${colors.accent} !important;
        }
      `}</style>

      <h1 style={{ color: colors.text, margin: '0 0 5px 0', fontSize: '2rem', fontWeight: 700 }}>
        Live Footage
      </h1>
      
      <p style={{ 
        color: colors.subText, 
        margin: '0 0 30px 0', 
        fontSize: '0.8rem', 
        fontWeight: 800, 
        letterSpacing: '1.5px' 
      }}>
        <span style={{ color: activeCount > 0 ? '#10b981' : '#ef4444' }}>●</span> 
        CCTV MONITORING — {activeCount} FEEDS ACTIVE
      </p>
      
      <div className="camera-grid">
        {CAMERAS.map((cam) => (
          <CameraFeed 
            key={cam.id} 
            label={cam.label} 
            stream={cam.stream} 
            colors={colors}
            onStatusChange={handleStatusChange}
          />
        ))}
      </div>
    </div>
  );
}