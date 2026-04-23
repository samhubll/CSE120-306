import { useEffect, useState } from "react";

import './styles/DamageMonitor.css';

// Sub-component for the History Grid
function HistorySection({ colors }) {
  const [history, setHistory] = useState([]);

  const fetchHistory = async () => {
    try {
      const response = await fetch("/api/history", {
        credentials: "include",
      });
      const data = await response.json();
      if (response.ok) {
        setHistory(data.history);
      } else {
        console.error("Backend returned error:", data.error);
      }
    } catch (err) {
      console.error("Proxy/Network error:", err);
    }
  };

  useEffect(() => {
    fetchHistory();
    const interval = setInterval(fetchHistory, 10000); // refresh every 10s
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="history-grid">
      {history.length > 0
        ? history.map((fileName, index) => (
            <div key={index} className="history-item">
              <img
                src={`/history_images/${fileName}`}
                alt={`Recent ${index}`}
              />
            </div>
          ))
        : // Placeholder boxes if no history exists yet
          Array.from({ length: 4 }, (_, i) => (
            // <div key={i} className="history-item" style={{ opacity: 0.2 }}>
            //   <div style={{ fontSize: "10px", color: colors.subText }}>
            //     Empty
            //   </div>
            // </div>
            <div key={i} className="history-item history-item--empty">
              <div>Empty</div>
            </div>
          ))}
    </div>
  );
}

export default function DamageMonitor({ darkMode }) {
  const [refreshHistory, setRefreshHistory] = useState(0);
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

  const MAX_FILE_SIZE = 50 * 1024 * 1024;

  // const colors = {
  //   pageBg: darkMode ? "#0f172a" : "#f8fafc",
  //   cardBg: darkMode ? "#1e293b" : "#ffffff",
  //   text: darkMode ? "#f8fafc" : "#1e293b",
  //   subText: darkMode ? "#94a3b8" : "#64748b",
  //   grid: darkMode ? "#334155" : "#e2e8f0",
  //   accent: "#6366f1",
  //   danger: "#ef4444",
  //   success: "#10b981",
  // };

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
      if (response.ok && data.success) {
        setImageResult(data);
        setRefreshHistory((prev) => prev + 1); // This triggers the history update!
      } else setError(data.message || "Image analysis failed");
    } catch {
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
    } catch {
      setError("Could not connect to server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!jobId) return;
    const interval = setInterval(async () => {
      try {
        const response = await fetch(`/api/jobs/${jobId}/status`, {
          credentials: "include",
        });
        const data = await response.json();
        if (response.ok && data.success) {
          setStatus(data);
          if (data.processing_done) {
            clearInterval(interval);
            if (data.summary)
              setVideoResult({ run_id: data.run_id, summary: data.summary });
            if (data.error) setError(data.error);
          }
        }
      } catch (err) {
        console.error("Polling error:", err);
      }
    }, 1500);
    return () => clearInterval(interval);
  }, [jobId]);

  const isDamaged =
    imageResult?.result?.damage_detected ??
    videoResult?.summary?.damage_detected ??
    false;

  return (
    <div className={`monitor-page ${darkMode ? 'dark' : ''}`}>
 
      {/* HEADER */}
      <header className="monitor-header">
        <h1 className="monitor-title">
          SYSTEM MONITOR <span className="monitor-title-accent">/ DAMAGE_DETECTOR</span>
        </h1>
      </header>
 
      <div className="main-layout">
 
        {/* LEFT COLUMN */}
        <div className="column">
          <div className="panel" style={{ minHeight: '300px' }}>
            <span className="panel-label">Recent Detections</span>
            <HistorySection key={refreshHistory} />
          </div>
 
          <div className="panel panel-fill">
            <span className="panel-label">Configuration</span>
 
            <div className="mode-toggle">
              <button
                className={`mode-btn ${mode === 'image' ? 'active' : ''}`}
                onClick={() => setMode('image')}
              >
                IMAGE
              </button>
              <button
                className={`mode-btn ${mode === 'video' ? 'active' : ''}`}
                onClick={() => setMode('video')}
              >
                VIDEO
              </button>
            </div>
 
            <label htmlFor="fileInput" className="upload-zone">
              <div className="upload-zone__icon">
                {mode === 'image' ? '🖼️' : '📽️'}
              </div>
              <div className="upload-zone__label">
                {(mode === 'image' ? imageFile?.name : videoFile?.name) || `Select ${mode}`}
              </div>
              <input
                id="fileInput"
                type="file"
                style={{ display: 'none' }}
                accept={mode === 'image' ? 'image/*' : 'video/*'}
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (!file || file.size > MAX_FILE_SIZE) return;
                  if (mode === 'image') { setImageFile(file); setImageResult(null); }
                  else { setVideoFile(file); setLiveUrl(''); }
                  setError('');
                }}
              />
            </label>
 
            <div style={{ marginTop: 'auto' }}>
              {error && <p className="error-text">{error}</p>}
              <button
                className="run-btn"
                onClick={mode === 'image' ? handleAnalyzeImage : handleAnalyzeVideo}
                disabled={loading || (mode === 'image' ? !imageFile : !videoFile)}
              >
                {loading ? 'PROCESSING...' : 'EXECUTE INFERENCE'}
              </button>
            </div>
          </div>
        </div>
 
        {/* MIDDLE COLUMN */}
        <div className="column">
          <div className="panel panel-fill">
            <span className="panel-label">Primary Viewport</span>
            <div className="preview-content">
              {!imageFile && !liveUrl && (
                <span className="preview-content__placeholder">
                  SYSTEM_READY: Awaiting Input...
                </span>
              )}
              {mode === 'image' && imageFile && (
                <img
                  src={
                    imageResult
                      ? `/history_images/${imageResult.result.annotated_image_name}`
                      : URL.createObjectURL(imageFile)
                  }
                  alt="Preview"
                  className="preview-content__image"
                />
              )}
              {mode === 'video' && liveUrl && (
                <img
                  src={liveUrl}
                  alt="Live Stream"
                  className="preview-content__stream"
                />
              )}
              {(imageResult || status?.processing_done) && (
                <div className={`preview-content__badge ${isDamaged ? 'preview-content__badge--damaged' : 'preview-content__badge--clear'}`}>
                  {isDamaged ? 'STATUS: DAMAGE_DETECTED' : 'STATUS: CLEAR'}
                </div>
              )}
            </div>
          </div>
        </div>
 
        {/* RIGHT COLUMN */}
        <div className="column">
          <div className="panel panel-fill">
            <span className="panel-label">Telemetric Data (JSON)</span>
            <pre className="json-display">
              {(() => {
                if (imageResult) return JSON.stringify(imageResult.result, null, 2);
                if (status)      return JSON.stringify(status, null, 2);
                return '// Initialize inference to stream data...';
              })()}
            </pre>
 
            <div className="metrics-panel">
              <h3 className="metrics-panel__title">METRICS</h3>
 
              <div className="metrics-panel__meta">
                <span className="metrics-panel__meta-label">Valid Set:</span>
                <span className="metrics-panel__meta-value">External</span>
              </div>
 
              <table className="metrics-table">
                <thead>
                  <tr>
                    <th>Metric</th>
                    <th>Score</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: 'mAP@50',    value: '75.2%' },
                    { label: 'Precision', value: '81.0%' },
                    { label: 'Recall',    value: '67.9%' },
                    { label: 'F1 Score',  value: '73.9%' },
                  ].map(row => (
                    <tr key={row.label}>
                      <td className="metrics-table__label">{row.label}</td>
                      <td className="metrics-table__value">{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
 
              <div className="metrics-panel__footer">
                ENGINE_INFO: RF-DETR Multi-Class v4.2 [28 Classes]
              </div>
            </div>
          </div>
        </div>
 
      </div>
    </div>
  );
}
