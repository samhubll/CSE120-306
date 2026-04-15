import { useEffect, useState } from "react";

/**
 * DamageMonitor Component
 * Integrates RF-DETR computer vision models with a dark-themed UI.
 * Features: Improved file validation, dynamic polling, and Live Footage styling.
 */
export default function DamageMonitor({ darkMode }) {
  const [mode, setMode] = useState("image");
  const [imageFile, setImageFile] = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [imageResult, setImageResult] = useState(null);
  const [videoResult, setVideoResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [jobId, setJobId] = useState(null);
  const [liveUrl, setLiveUrl] = useState("");
  const [status, setStatus] = useState(null);

  // --- Constants for Validation ---
  const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB limit

  // --- API Handlers ---
  const handleAnalyzeImage = async () => {
    if (!imageFile) {
      setError("No image uploaded");
      return;
    }
    setLoading(true);
    setError("");
    setImageResult(null);

    const formData = new FormData();
    formData.append("image", imageFile);

    try {
      const response = await fetch("/api/analyze-image", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await response.json();
      if (response.ok && data.success) setImageResult(data);
      else setError(data.message || "Image analysis failed");
    } catch (err) {
      setError("Could not connect to server");
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeVideo = async () => {
    if (!videoFile) {
      setError("No video uploaded");
      return;
    }
    setLoading(true);
    setError("");
    setVideoResult(null);

    const formData = new FormData();
    formData.append("video", videoFile);

    try {
      const response = await fetch("/api/analyze-video", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setJobId(data.job_id);
        setLiveUrl(data.live_url);
      } else setError(data.message || "Video analysis failed");
    } catch (err) {
      setError("Could not connect to server");
    } finally {
      setLoading(false);
    }
  };

  // --- Status Polling for Video Jobs ---
  useEffect(() => {
    if (!jobId) return;
    const interval = setInterval(async () => {
      try {
        const response = await fetch(`/api/jobs/${jobId}/status`, { credentials: "include" });
        const data = await response.json();
        if (response.ok && data.success) {
          setStatus(data);
          if (data.processing_done) {
            clearInterval(interval);
            if (data.summary) setVideoResult({ run_id: data.run_id, summary: data.summary });
            if (data.error) setError(data.error);
          }
        }
      } catch (err) { console.error("Polling error:", err); }
    }, 1500);
    return () => clearInterval(interval);
  }, [jobId]);

  // --- UI Theme Configuration ---
  const colors = {
    pageBg: darkMode ? '#0f172a' : '#f8fafc',
    cardBg: darkMode ? '#1e293b' : '#ffffff',
    text: darkMode ? '#f8fafc' : '#1e293b',
    subText: darkMode ? '#94a3b8' : '#64748b',
    grid: darkMode ? '#334155' : '#e2e8f0',
    accent: '#6366f1',
    danger: '#ef4444',
    success: '#10b981'
  };

  const imageDamaged = imageResult?.result?.damage_detected;

  return (
    <div className="page" style={{ 
      padding: "20px 40px", 
      minHeight: "100vh", 
      backgroundColor: colors.pageBg,
      color: colors.text,
      transition: "0.3s ease",
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      boxSizing: 'border-box'
    }}>
      <style>{`
        .container { width: 100%; max-width: 800px; }
        .dm-card {
          background-color: ${colors.cardBg};
          border: 1px solid ${colors.grid};
          border-radius: 20px;
          padding: 30px;
          box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1);
          margin-bottom: 24px;
        }
        .mode-selector {
          display: flex;
          background: ${darkMode ? '#0f172a' : '#f1f5f9'};
          padding: 6px;
          border-radius: 14px;
          margin-bottom: 24px;
          width: fit-content;
        }
        .mode-btn {
          padding: 10px 30px;
          border: none;
          border-radius: 10px;
          cursor: pointer;
          font-weight: 700;
          transition: 0.2s;
          background: transparent;
          color: ${colors.subText};
        }
        .mode-btn.active {
          background: ${colors.cardBg};
          color: ${colors.accent};
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        .upload-zone {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          border: 2px dashed ${colors.grid};
          border-radius: 16px;
          padding: 50px 20px;
          text-align: center;
          margin-bottom: 24px;
          transition: all 0.3s ease;
          cursor: pointer;
          background: ${darkMode ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.01)'};
        }
        .upload-zone:hover { 
          border-color: ${colors.accent}; 
          background: ${darkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)'}; 
        }
        .dm-btn-main {
          width: 100%;
          background: ${colors.accent};
          color: white;
          border: none;
          padding: 16px;
          border-radius: 12px;
          font-size: 1rem;
          font-weight: 800;
          cursor: pointer;
          transition: 0.2s;
        }
        .dm-btn-main:hover { filter: brightness(1.1); transform: translateY(-2px); }
        .dm-btn-main:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
        .result-pre {
          background: #000;
          color: #10b981;
          padding: 20px;
          border-radius: 12px;
          font-size: 0.85rem;
          margin-top: 10px;
          border: 1px solid ${colors.grid};
          overflow-x: auto;
        }
      `}</style>

      <div className="container">
        <header style={{ marginBottom: '40px' }}>
          <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: 800 }}>Damage Monitor</h1>
          <p style={{ color: colors.subText, margin: "5px 0 0 0" }}>System Interface V4.0</p>
        </header>

        <div className="dm-card">
          <div className="mode-selector">
            <button className={`mode-btn ${mode === 'image' ? 'active' : ''}`} onClick={() => { setMode('image'); setError(""); }}>IMAGE</button>
            <button className={`mode-btn ${mode === 'video' ? 'active' : ''}`} onClick={() => { setMode('video'); setError(""); }}>VIDEO</button>
          </div>

          <label htmlFor="fileInput" className="upload-zone">
            <div style={{ fontSize: '3rem', marginBottom: '10px', opacity: 0.5 }}>{mode === 'image' ? '🖼️' : '📽️'}</div>
            <p style={{ fontSize: '1.1rem', marginBottom: '8px', fontWeight: 600 }}>
              {(mode === 'image' ? imageFile : videoFile) 
                ? (mode === 'image' ? imageFile.name : videoFile.name) 
                : `Select ${mode.charAt(0).toUpperCase() + mode.slice(1)} File`}
            </p>
            <p style={{ color: colors.subText, fontSize: '0.85rem' }}>Click to browse local files</p>
            
            <input 
              id="fileInput"
              type="file" 
              style={{ display: 'none' }} 
              accept={mode === 'image' ? "image/*" : "video/*"}
              onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;

              // Validation logic
              if (file.size > MAX_FILE_SIZE) {
                setError("File exceeds 50MB limit");
                return;
              }

              if (mode === 'image') {
                setImageFile(file);
                setVideoFile(null);
              } else {
                setVideoFile(file);
                setImageFile(null);
              }
              setError("");
            }}
            />
          </label>

          <button 
            className="dm-btn-main" 
            onClick={mode === 'image' ? handleAnalyzeImage : handleAnalyzeVideo}
            disabled={loading || (mode === 'image' ? !imageFile : !videoFile)}
          >
            {loading ? "PROCESSING ENGINE ACTIVE..." : `RUN ${mode.toUpperCase()} ANALYSIS`}
          </button>

          {error && <p style={{ color: colors.danger, marginTop: '20px', fontWeight: 700, textAlign: 'center' }}>{error}</p>}
        </div>

        {/* --- Image Detection Results --- */}
        {imageResult && (
          <div className="dm-card">
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>DETECTION SUMMARY</h3>
                <span style={{ 
                  padding: '8px 16px', 
                  borderRadius: '20px', 
                  backgroundColor: imageDamaged ? colors.danger : colors.success,
                  color: 'white',
                  fontWeight: 900,
                  fontSize: '0.7rem',
                  boxShadow: `0 0 15px ${imageDamaged ? colors.danger : colors.success}44`
                }}>
                  {imageDamaged ? "⚠️ DAMAGE DETECTED" : "✅ CLEAR"}
                </span>
             </div>
             <div style={{ color: colors.subText, fontSize: '0.75rem', fontWeight: 700, marginBottom: '5px' }}>RAW INFERENCE DATA</div>
             <pre className="result-pre">{JSON.stringify(imageResult.result, null, 2)}</pre>
          </div>
        )}

        {/* --- Video Inference Stream --- */}
        {mode === 'video' && liveUrl && (
          <div className="dm-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '15px' }}>
              <span style={{ 
                width: '8px', 
                height: '8px', 
                backgroundColor: status?.processing_done ? colors.subText : colors.success, 
                borderRadius: '50%',
                animation: status?.processing_done ? 'none' : 'pulse 2s infinite' 
              }} />
              <h3 style={{ fontSize: '0.9rem', margin: 0 }}>LIVE INFERENCE PREVIEW</h3>
            </div>
            <div style={{ borderRadius: '12px', overflow: 'hidden', backgroundColor: '#000', border: `1px solid ${colors.grid}` }}>
              <img src={liveUrl} alt="Inference Stream" style={{ width: '100%', display: 'block' }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}