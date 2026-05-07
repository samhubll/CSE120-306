import React, { useState, useRef, useEffect } from 'react';

// Configuration: Edit camera details here
// const CAMERAS = [
//   { id: 0, label: "Camera 1", stream: "/api/camera/0/live-processed" },
//   { id: 1, label: "Camera 2", stream: "/api/camera/1/live-processed" },
//   { id: 2, label: "Camera 3", stream: "/api/camera/2/live-processed" },
//   { id: 3, label: "Camera 4", stream: "/api/camera/3/live-processed" },
//   { id: 4, label: "Camera 5", stream: "/api/camera/4/live-processed" },
//   { id: 5, label: "Camera 6", stream: "/api/camera/5/live-processed" },
// ];
const CAMERAS = [
  { id: 0, label: "Mac Webcam", stream: "/api/camera/0/live-processed" },
  { id: 1, label: "Camera 02",  stream: "/api/camera/1/live-processed"},
];

function CameraFeed({ label, stream, colors, onStatusChange }) {
  const [isOffline, setIsOffline] = useState(false);
  const containerRef = useRef(null);

  const handleError = (e) => {
    if (!isOffline) {
      e.target.style.display = "none";
      setIsOffline(true);
      onStatusChange(label, false);
    }
  };

  const handleToggleFullScreen = () => {
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch((err) => {
        console.error(`Error attempting to enable full-screen mode: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  return (
    <div 
      ref={containerRef}
      className="camera-feed" 
      onClick={handleToggleFullScreen}
      style={{
        backgroundColor: colors.cardBg,
        borderRadius: '16px',
        overflow: 'hidden',
        border: `1px solid ${colors.grid}`,
        transition: '0.3s',
        cursor: 'zoom-in',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      <div className="camera-feed__header" style={{
        padding: '12px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        borderBottom: `1px solid ${colors.grid}`,
        backgroundColor: colors.cardBg
      }}>
        <span className="status-dot" style={{
          width: '8px',
          height: '8px',
          backgroundColor: isOffline ? '#ef4444' : '#10b981',
          borderRadius: '50%',
          boxShadow: isOffline ? '0 0 8px #ef4444' : '0 0 8px #10b981',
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
  flex: 1,
  aspectRatio: '16/9',
  backgroundColor: '#000',
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center'
}}>
  <img
    src={stream}
    alt={label}
    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
    onError={handleError}
  />
  {isOffline && (
    <div style={{
      color: '#ef4444',
      fontSize: '0.75rem',
      fontWeight: '900',
      letterSpacing: '1px',
      textAlign: 'center'
    }}>
      FEED UNAVAILABLE
    </div>
  )}
</div>
    </div>
  );
}

export default function LiveFootage({ darkMode }) {
  // Track status of all feeds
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
      padding: "20px 40px 40px 40px", 
      minHeight: "100vh", 
      backgroundColor: colors.pageBg,
      transition: "background-color 0.3s ease",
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
          50% { opacity: 0.4; }
          100% { opacity: 1; }
        }

        .status-dot {
          animation: pulse 2s infinite ease-in-out;
        }

        .camera-feed:hover {
          border-color: ${colors.accent} !important;
          box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);
        }

        /* Ensure header stays visible and styled correctly in native fullscreen */
        .camera-feed:fullscreen {
          padding: 0;
          background-color: #000 !important;
        }
        
        .camera-feed:fullscreen .camera-feed__header {
          position: absolute;
          top: 0;
          width: 100%;
          z-index: 10;
          background: rgba(30, 41, 59, 0.8) !important;
          backdrop-filter: blur(4px);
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
        letterSpacing: '1.5px',
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
      }}>
        <span style={{ 
          color: activeCount > 0 ? '#10b981' : '#ef4444',
          fontSize: '12px'
        }}>●</span> 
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