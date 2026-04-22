import { useEffect, useState } from "react";

<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
import './styles/DamageMonitor.css';

// Sub-component for the History Grid
=======
// Sub-component for the History Grid (Kept exactly as is)
>>>>>>> 9dcb5ac (feat: lift damage monitor state to App for persistence)
function HistorySection({ colors }) {
=======
// Updated Sub-component to accept onSelect prop
function HistorySection({ colors, onSelect }) {
>>>>>>> 3efa854 (feat/able to select previews images to view it)
=======
// --- Sub-component: HistorySection ---
// Updated to handle 'expanded' prop for displaying more than 4 items
function HistorySection({ colors, onSelect, expanded }) {
>>>>>>> 6cc627c (feat: more past images, able to expand the gallery. Close issue #152)
  const [history, setHistory] = useState([]);

  const fetchHistory = async () => {
    try {
      const response = await fetch("/api/history", {
        credentials: "include",
      });
      const data = await response.json();
      if (response.ok && data.history) {
        setHistory(data.history);
      }
    } catch (err) {
      console.error("History fetch error:", err);
    }
  };

  useEffect(() => {
    fetchHistory();
    const interval = setInterval(fetchHistory, 10000);
    return () => clearInterval(interval);
  }, []);

  // Use a fallback empty array to prevent .slice errors
  const safeHistory = history || [];
  const displayedHistory = expanded ? safeHistory : safeHistory.slice(0, 4);

  return (
    <div className="history-grid">
      {safeHistory.length > 0
        ? displayedHistory.map((fileName, index) => (
            <div
              key={`${fileName}-${index}`}
              className="history-item"
              style={{
                cursor: "pointer",
                height: expanded ? "180px" : "120px",
                transition: "0.2s ease-in-out",
              }}
              onClick={() => onSelect(fileName)}
            >
              <img
                src={`/history_images/${fileName}`}
                alt={`Detection ${index}`}
                loading="lazy"
              />
            </div>
          ))
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
        : 
          Array.from({ length: 4 }, (_, i) => (
            // <div key={i} className="history-item" style={{ opacity: 0.2 }}>
            //   <div style={{ fontSize: "10px", color: colors.subText }}>
            //     Empty
            //   </div>
            // </div>
            <div key={i} className="history-item history-item--empty">
              <div>Empty</div>
=======
        : Array.from({ length: 4 }, (_, i) => (
=======
        : 
          Array.from({ length: 4 }, (_, i) => (
>>>>>>> 3efa854 (feat/able to select previews images to view it)
=======
        : Array.from({ length: 4 }, (_, i) => (
>>>>>>> 0b41161 (feat/json history presistance)
            <div key={i} className="history-item" style={{ opacity: 0.2 }}>
              <div style={{ fontSize: "10px", color: colors.subText }}>
                Empty
              </div>
>>>>>>> 33c16d9 (fix/overflow text on image select)
            </div>
          ))}
    </div>
  );
}

export default function DamageMonitor({
  darkMode,
  imageFile,
  setImageFile,
  videoFile,
  setVideoFile,
  imageResult,
  setImageResult,
  videoResult,
  setVideoResult,
  mode,
  setMode,
}) {
  const [refreshHistory, setRefreshHistory] = useState(0);
  const [historyExpanded, setHistoryExpanded] = useState(false); // NEW STATE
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

  const handleSelectHistory = async (fileName) => {
    setMode("image");
    setImageFile({ name: fileName });
    setImageResult(null);
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`/api/history/${fileName}`, {
        credentials: "include",
      });
      const data = await response.json();

      if (response.ok && data.success && data.result) {
        setImageResult({
          success: true,
          result: data.result,
        });
      } else {
        setError(data.message || "Failed to load history");
      }
    } catch (err) {
      console.error(err);
      setError("Network error loading history");
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeImage = async () => {
    if (!imageFile) {
      setError("No image selected");
      return;
    }
    if (!(imageFile instanceof File)) {
      setError("Please upload a new image or view existing data in History.");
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
        setRefreshHistory((prev) => prev + 1);
      } else {
        setError(data.message || "Analysis failed (400)");
      }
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

  const maxSeverity = imageResult?.result?.summary?.max_severity || "None";

  return (
<<<<<<< HEAD
    <div className={`monitor-page ${darkMode ? 'dark' : ''}`}>
 
      {/* HEADER */}
      <header className="monitor-header">
        <h1 className="monitor-title">
          SYSTEM MONITOR <span className="monitor-title-accent">/ DAMAGE_DETECTOR</span>
=======
    <div
      style={{
        backgroundColor: colors.pageBg,
        color: colors.text,
        height: "100vh",
        padding: "20px",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <style>{
        /* css */ `
  /* 1. Reset & Global - Prevents the outer scrollbar */
  body, #root {
    margin: 0;
    padding: 0;
    overflow: hidden;
    height: 100vh;
    width: 100vw;
  }

  .main-layout { 
    display: grid; 
    /* Dynamic grid: switches between 3 columns and 1 full column */
    grid-template-columns: ${historyExpanded ? "1fr 0px 0px" : "300px 1fr 380px"}; 
    gap: ${historyExpanded ? "0px" : "20px"}; 
    flex: 1; 
    height: calc(100vh - 100px); /* Adjust based on your header height */
    min-height: 0;
    transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
    overflow: hidden;
  }

  .column { 
    display: flex; 
    flex-direction: column; 
    gap: 20px; 
    height: 100%; 
    min-height: 0; 
  }

  /* Smoothly hide the other panels when history is expanded */
  .column-hide-on-expand {
    opacity: ${historyExpanded ? 0 : 1};
    visibility: ${historyExpanded ? "hidden" : "visible"};
    pointer-events: ${historyExpanded ? "none" : "auto"};
    transition: opacity 0.3s ease;
  }

  .panel { 
    background: ${colors.cardBg}; 
    border: 1px solid ${colors.grid}; 
    border-radius: 12px; 
    padding: 24px; 
    display: flex; 
    flex-direction: column; 
    min-height: 0;
  }

  .panel-fill { flex: 1; min-height: 0; overflow: hidden; }

  /* 2. Fixed History Panel & Grid */
  .panel-history { 
  /* Only grow and scroll if expanded is true */
  flex: ${historyExpanded ? "1" : "none"}; 
  overflow-y: ${historyExpanded ? "auto" : "hidden"}; 
  scrollbar-width: thin;
  min-height: 0;
}

  .history-grid { 
  display: grid; 
  /* 4 columns if expanded, 2 columns if in the sidebar */
  grid-template-columns: ${historyExpanded ? "repeat(4, 1fr)" : "1fr 1fr"}; 
  gap: 15px; 
  /* Prevent padding from pushing the container out */
  padding: 2px; 
}

  .history-item {
  width: 100%;
  aspect-ratio: 16 / 9;
  background: #000;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid ${colors.grid};
}

  .history-item:hover { 
    transform: translateY(-2px); 
    border-color: ${colors.accent};
  }

  .history-item img { 
    width: 100%; 
    height: 100%; 
    object-fit: cover; /* Fills the box completely, no gaps */
  }

  /* 3. UI Elements */
  .label { 
    font-size: 11px; 
    font-weight: 800; 
    color: ${colors.subText}; 
    text-transform: uppercase; 
    margin-bottom: 16px; 
    display: block; 
    letter-spacing: 1px; 
  }

  .expand-btn { 
    background: ${historyExpanded ? colors.accent : colors.pageBg}; 
    border: 1px solid ${colors.grid}; 
    color: ${historyExpanded ? "#fff" : colors.accent}; 
    font-size: 9px; 
    font-weight: 800; 
    padding: 4px 8px; 
    border-radius: 4px; 
    cursor: pointer; 
    transition: 0.2s ease-in-out;
  }

  .mode-toggle { display: flex; background: ${colors.pageBg}; padding: 4px; border-radius: 10px; margin-bottom: 20px; border: 1px solid ${colors.grid}; }
  .mode-btn { flex: 1; border: none; padding: 10px; border-radius: 7px; cursor: pointer; font-weight: 700; font-size: 11px; color: ${colors.subText}; background: transparent; transition: 0.2s; }
  .mode-btn.active { background: ${colors.cardBg}; color: ${colors.accent}; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
  
  .upload-zone { border: 2px dashed ${colors.grid}; border-radius: 12px; padding: 20px; margin-bottom: 7px; text-align: center; cursor: pointer; transition: 0.3s; background: ${colors.pageBg}50; overflow: hidden; display: flex; flex-direction: column; align-items: center; justify-content: center; }
  .preview-content { flex: 1; background: #000; border-radius: 8px; position: relative; overflow: hidden; border: 1px solid ${colors.grid}; min-height: 0; display: flex; align-items: center; justify-content: center; }
  .json-display { flex: 1; background: #000; color: ${colors.success}; padding: 20px; border-radius: 8px; font-family: 'Monaco', monospace; font-size: 11px; overflow-y: auto; overflow-x: hidden; white-space: pre-wrap; word-break: break-all; border: 1px solid ${colors.grid}; }
  .run-btn { width: 100%; background: ${colors.accent}; color: white; border: none; padding: 16px; border-radius: 10px; font-weight: 800; cursor: pointer; margin-top: 1vh; transition: 0.2s; }
`
      }</style>

      <header style={{ marginBottom: "20px" }}>
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
        <h1 style={{ margin: 0, fontSize: "1.5rem", fontWeight: 900, letterSpacing: "-0.5px" }}>
          SYSTEM MONITOR <span style={{ color: colors.accent }}>/ DAMAGE_DETECTOR</span>
>>>>>>> 9dcb5ac (feat: lift damage monitor state to App for persistence)
=======
=======
>>>>>>> 0b41161 (feat/json history presistance)
        <h1
          style={{
            margin: 0,
            fontSize: "1.5rem",
            fontWeight: 900,
            letterSpacing: "-0.5px",
          }}
        >
          SYSTEM MONITOR{" "}
          <span style={{ color: colors.accent }}>/ DAMAGE_DETECTOR</span>
<<<<<<< HEAD
>>>>>>> 33c16d9 (fix/overflow text on image select)
=======
        <h1 style={{ margin: 0, fontSize: "1.5rem", fontWeight: 900, letterSpacing: "-0.5px" }}>
          SYSTEM MONITOR <span style={{ color: colors.accent }}>/ DAMAGE_DETECTOR</span>
>>>>>>> 3efa854 (feat/able to select previews images to view it)
=======
>>>>>>> 0b41161 (feat/json history presistance)
        </h1>
      </header>
<<<<<<< HEAD
 
      <div className="main-layout">
<<<<<<< HEAD
 
        {/* LEFT COLUMN */}
=======
>>>>>>> 9dcb5ac (feat: lift damage monitor state to App for persistence)
        <div className="column">
<<<<<<< HEAD
          <div className="panel" style={{ minHeight: '300px' }}>
            <span className="panel-label">Recent Detections</span>
            <HistorySection key={refreshHistory} />
=======
          <div className="panel" style={{ minHeight: "300px" }}>
            <span className="label">Recent Detections</span>
<<<<<<< HEAD
            <HistorySection colors={colors} key={refreshHistory} onSelect={handleSelectHistory} />
>>>>>>> 3efa854 (feat/able to select previews images to view it)
=======
=======

      <div
        className="main-layout"
        style={{
          display: "grid",
          gridTemplateColumns: historyExpanded
            ? "1fr 0px 0px"
            : "300px 1fr 380px",
          gap: historyExpanded ? "0px" : "20px",
          flex: 1,
          minHeight: 0,
          height: "calc(100vh - 100px)", // Forces layout to stay within screen bounds
          overflow: "hidden", // Prevents the outer scrollbar
          transition: "grid-template-columns 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
        }}
      >
        {/* --- COLUMN 1: HISTORY & CONFIG --- */}
        <div
          className="column"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            minWidth: 0,
          }}
        >
          <div
            className={`panel ${historyExpanded ? "panel-history" : ""}`}
            style={{
              flex: historyExpanded ? 1 : "unset",
              minHeight: historyExpanded ? "100%" : "300px",
              transition: "all 0.4s",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px",
              }}
            >
              <span className="label" style={{ margin: 0 }}>
                {historyExpanded
                  ? "Historical Archive / Fullscreen"
                  : "Recent Detections"}
              </span>
              <button
                className="expand-btn"
                onClick={() => setHistoryExpanded(!historyExpanded)}
                style={{
                  backgroundColor: historyExpanded
                    ? colors.accent
                    : "transparent",
                  color: historyExpanded ? "#fff" : colors.accent,
                  border: `1px solid ${colors.accent}`,
                }}
              >
                {historyExpanded ? "CLOSE FULLSCREEN" : "VIEW ALL"}
              </button>
            </div>

>>>>>>> 6cc627c (feat: more past images, able to expand the gallery. Close issue #152)
            <HistorySection
              colors={colors}
              key={refreshHistory}
              onSelect={(fileName) => {
                handleSelectHistory(fileName);
                setHistoryExpanded(false); // Auto-close on selection
              }}
              expanded={historyExpanded}
            />
>>>>>>> 0b41161 (feat/json history presistance)
          </div>
<<<<<<< HEAD
 
          <div className="panel panel-fill">
            <span className="panel-label">Configuration</span>
 
            <div className="mode-toggle">
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
              <button
                className={`mode-btn ${mode === 'image' ? 'active' : ''}`}
                onClick={() => setMode('image')}
=======
              <button
                className={`mode-btn ${mode === "image" ? "active" : ""}`}
                onClick={() => setMode("image")}
>>>>>>> 33c16d9 (fix/overflow text on image select)
=======
              <button
                className={`mode-btn ${mode === "image" ? "active" : ""}`}
                onClick={() => setMode("image")}
>>>>>>> 0b41161 (feat/json history presistance)
              >
                IMAGE
              </button>
              <button
<<<<<<< HEAD
<<<<<<< HEAD
                className={`mode-btn ${mode === 'video' ? 'active' : ''}`}
                onClick={() => setMode('video')}
              >
                VIDEO
              </button>
=======
              <button className={`mode-btn ${mode === "image" ? "active" : ""}`} onClick={() => setMode("image")}>IMAGE</button>
              <button className={`mode-btn ${mode === "video" ? "active" : ""}`} onClick={() => setMode("video")}>VIDEO</button>
>>>>>>> 9dcb5ac (feat: lift damage monitor state to App for persistence)
=======
=======
>>>>>>> 0b41161 (feat/json history presistance)
                className={`mode-btn ${mode === "video" ? "active" : ""}`}
                onClick={() => setMode("video")}
              >
                VIDEO
              </button>
<<<<<<< HEAD
>>>>>>> 33c16d9 (fix/overflow text on image select)
=======
              <button className={`mode-btn ${mode === "image" ? "active" : ""}`} onClick={() => setMode("image")}>IMAGE</button>
              <button className={`mode-btn ${mode === "video" ? "active" : ""}`} onClick={() => setMode("video")}>VIDEO</button>
>>>>>>> 3efa854 (feat/able to select previews images to view it)
=======
>>>>>>> 0b41161 (feat/json history presistance)
            </div>
 
            <label htmlFor="fileInput" className="upload-zone">
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
              <div className="upload-zone__icon">
                {mode === 'image' ? '🖼️' : '📽️'}
              </div>
              <div className="upload-zone__label">
                {(mode === 'image' ? imageFile?.name : videoFile?.name) || `Select ${mode}`}
=======
              <div style={{ fontSize: "24px", marginBottom: "8px" }}>{mode === "image" ? "🖼️" : "📽️"}</div>
              <div style={{ fontSize: "12px", fontWeight: 700 }}>
                {(mode === "image" ? imageFile?.name : videoFile?.name) || `Select ${mode}`}
>>>>>>> 9dcb5ac (feat: lift damage monitor state to App for persistence)
=======
              <div style={{ fontSize: "24px", marginBottom: "8px" }}>
                {mode === "image" ? "🖼️" : "📽️"}
              </div>
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  width: "100%", // Fill the width of the dotted box
                  whiteSpace: "nowrap", // Force text onto one line
                  overflow: "hidden", // Hide the extra characters
                  textOverflow: "ellipsis", // Add the "..."
                }}
                title={mode === "image" ? imageFile?.name : videoFile?.name} // Shows full name on hover
              >
                {(mode === "image" ? imageFile?.name : videoFile?.name) ||
                  `Select ${mode}`}
>>>>>>> 33c16d9 (fix/overflow text on image select)
=======
              <div style={{ fontSize: "24px", marginBottom: "8px" }}>{mode === "image" ? "🖼️" : "📽️"}</div>
              {/* Added Overflow Fix here */}
              <div style={{ 
                fontSize: "12px", fontWeight: 700, width: "100%", 
                whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" 
              }} title={mode === "image" ? imageFile?.name : videoFile?.name}>
                {(mode === "image" ? imageFile?.name : videoFile?.name) || `Select ${mode}`}
>>>>>>> 3efa854 (feat/able to select previews images to view it)
=======
              <div style={{ fontSize: "24px", marginBottom: "8px" }}>
                {mode === "image" ? "🖼️" : "📽️"}
              </div>
              {/* Added Overflow Fix here */}
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  width: "100%",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
                title={mode === "image" ? imageFile?.name : videoFile?.name}
              >
                {(mode === "image" ? imageFile?.name : videoFile?.name) ||
                  `Select ${mode}`}
>>>>>>> 0b41161 (feat/json history presistance)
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
<<<<<<< HEAD
 
            <div style={{ marginTop: 'auto' }}>
              {error && <p className="error-text">{error}</p>}
              <button
                className="run-btn"
                onClick={mode === 'image' ? handleAnalyzeImage : handleAnalyzeVideo}
                disabled={loading || (mode === 'image' ? !imageFile : !videoFile)}
=======

            <div style={{ marginTop: "auto" }}>
              {error && (
                <p
                  style={{
                    color: colors.danger,
                    fontSize: "11px",
                    textAlign: "center",
                    marginBottom: "10px",
                  }}
                >
                  {error}
                </p>
              )}
              <button
                className="run-btn"
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
                onClick={mode === "image" ? handleAnalyzeImage : handleAnalyzeVideo}
                disabled={loading || (mode === "image" ? !imageFile : !videoFile)}
>>>>>>> 9dcb5ac (feat: lift damage monitor state to App for persistence)
=======
=======
>>>>>>> 0b41161 (feat/json history presistance)
                onClick={
                  mode === "image" ? handleAnalyzeImage : handleAnalyzeVideo
                }
                disabled={
                  loading || (mode === "image" ? !imageFile : !videoFile)
                }
<<<<<<< HEAD
>>>>>>> 33c16d9 (fix/overflow text on image select)
=======
                onClick={mode === "image" ? handleAnalyzeImage : handleAnalyzeVideo}
                disabled={loading || (mode === "image" ? !imageFile : !videoFile)}
>>>>>>> 3efa854 (feat/able to select previews images to view it)
=======
>>>>>>> 0b41161 (feat/json history presistance)
              >
                {loading ? 'PROCESSING...' : 'EXECUTE INFERENCE'}
              </button>
=======

          {/* Configuration Panel - Hidden when History is Fullscreen */}
          {!historyExpanded && (
            <div className="panel panel-fill">
              <span className="label">Configuration</span>
              <div className="mode-toggle">
                <button
                  className={`mode-btn ${mode === "image" ? "active" : ""}`}
                  onClick={() => setMode("image")}
                >
                  IMAGE
                </button>
                <button
                  className={`mode-btn ${mode === "video" ? "active" : ""}`}
                  onClick={() => setMode("video")}
                >
                  VIDEO
                </button>
              </div>

              <label htmlFor="fileInput" className="upload-zone">
                <div style={{ fontSize: "24px", marginBottom: "8px" }}>
                  {mode === "image" ? "🖼️" : "📽️"}
                </div>
                <div
                  style={{
                    fontSize: "12px",
                    fontWeight: 700,
                    width: "100%",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                  title={mode === "image" ? imageFile?.name : videoFile?.name}
                >
                  {(mode === "image" ? imageFile?.name : videoFile?.name) ||
                    `Select ${mode}`}
                </div>
                <input
                  id="fileInput"
                  type="file"
                  style={{ display: "none" }}
                  accept={mode === "image" ? "image/*" : "video/*"}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file || file.size > MAX_FILE_SIZE) return;
                    if (mode === "image") {
                      setImageFile(file);
                      setImageResult(null);
                    } else {
                      setVideoFile(file);
                      setLiveUrl("");
                    }
                    setError("");
                  }}
                />
              </label>

              <div style={{ marginTop: "auto" }}>
                {error && (
                  <p
                    style={{
                      color: colors.danger,
                      fontSize: "11px",
                      textAlign: "center",
                      marginBottom: "10px",
                    }}
                  >
                    {error}
                  </p>
                )}
                <button
                  className="run-btn"
                  onClick={
                    mode === "image" ? handleAnalyzeImage : handleAnalyzeVideo
                  }
                  disabled={
                    loading || (mode === "image" ? !imageFile : !videoFile)
                  }
                >
                  {loading ? "PROCESSING..." : "EXECUTE INFERENCE"}
                </button>
              </div>
>>>>>>> 6cc627c (feat: more past images, able to expand the gallery. Close issue #152)
            </div>
          )}
        </div>
<<<<<<< HEAD
 
        {/* MIDDLE COLUMN */}
=======

<<<<<<< HEAD
>>>>>>> 9dcb5ac (feat: lift damage monitor state to App for persistence)
        <div className="column">
=======
        {/* --- COLUMN 2: VIEWPORT (HIDDEN ON EXPAND) --- */}
        <div
          className="column"
          style={{
            display: historyExpanded ? "none" : "flex",
            opacity: historyExpanded ? 0 : 1,
            transition: "opacity 0.3s",
          }}
        >
>>>>>>> 6cc627c (feat: more past images, able to expand the gallery. Close issue #152)
          <div className="panel panel-fill">
            <span className="panel-label">Primary Viewport</span>
            <div className="preview-content">
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
              {!imageFile && !liveUrl && (
                <span className="preview-content__placeholder">
                  SYSTEM_READY: Awaiting Input...
                </span>
              )}
              {mode === 'image' && imageFile && (
=======
              {!imageFile && !liveUrl && <span style={{ color: colors.subText }}>SYSTEM_READY: Awaiting Input...</span>}
=======
=======
>>>>>>> 0b41161 (feat/json history presistance)
              {!imageFile && !liveUrl && (
                <span style={{ color: colors.subText }}>
                  SYSTEM_READY: Awaiting Input...
                </span>
              )}
<<<<<<< HEAD
>>>>>>> 33c16d9 (fix/overflow text on image select)
=======
              {!imageFile && !liveUrl && <span style={{ color: colors.subText }}>SYSTEM_READY: Awaiting Input...</span>}
>>>>>>> 3efa854 (feat/able to select previews images to view it)
=======
              {loading && (
                <div
                  style={{
                    position: "absolute",
                    top: "10px",
                    right: "10px",
                    fontSize: "11px",
                    background: "rgba(0,0,0,0.6)",
                    padding: "6px 10px",
                    borderRadius: "6px",
                  }}
                >
                  Loading...
                </div>
              )}
>>>>>>> 0b41161 (feat/json history presistance)
              {mode === "image" && imageFile && (
>>>>>>> 9dcb5ac (feat: lift damage monitor state to App for persistence)
                <img
                  src={
                    imageResult?.result?.annotated_image_name
                      ? `/history_images/${imageResult.result.annotated_image_name}`
                      : imageFile instanceof File
                        ? URL.createObjectURL(imageFile)
                        : null
                  }
                  alt="Preview"
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
                  className="preview-content__image"
                />
              )}
              {mode === 'video' && liveUrl && (
                <img
                  src={liveUrl}
                  alt="Live Stream"
                  className="preview-content__stream"
=======
                  style={{ width: "100%", height: "100%", objectFit: "cover", backgroundColor: "black" }}
>>>>>>> 9dcb5ac (feat: lift damage monitor state to App for persistence)
=======
=======
>>>>>>> 0b41161 (feat/json history presistance)
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    backgroundColor: "black",
                  }}
<<<<<<< HEAD
>>>>>>> 33c16d9 (fix/overflow text on image select)
=======
                  style={{ width: "100%", height: "100%", objectFit: "cover", backgroundColor: "black" }}
>>>>>>> 3efa854 (feat/able to select previews images to view it)
=======
>>>>>>> 0b41161 (feat/json history presistance)
                />
              )}
              {mode === "video" && liveUrl && (
                <img
                  src={liveUrl}
                  alt="Live Stream"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                  }}
                />
              )}
              {(imageResult || status?.processing_done) && (
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
                <div className={`preview-content__badge ${isDamaged ? 'preview-content__badge--damaged' : 'preview-content__badge--clear'}`}>
                  {isDamaged ? 'STATUS: DAMAGE_DETECTED' : 'STATUS: CLEAR'}
=======
=======
>>>>>>> 3efa854 (feat/able to select previews images to view it)
                <div style={{
                  position: "absolute", bottom: "20px", right: "20px", padding: "8px 16px", borderRadius: "6px",
                  backgroundColor: isDamaged ? colors.danger : colors.success, color: "white", fontWeight: 900, fontSize: "11px", boxShadow: "0 4px 12px rgba(0,0,0,0.5)"
                }}>
<<<<<<< HEAD
=======
=======
>>>>>>> 0b41161 (feat/json history presistance)
                <div
                  style={{
                    position: "absolute",
                    bottom: "20px",
                    right: "20px",
                    padding: "8px 16px",
                    borderRadius: "6px",
                    backgroundColor:
                      maxSeverity === "Critical"
                        ? colors.danger
                        : maxSeverity === "Moderate"
                          ? "#ffa500"
                          : isDamaged
                            ? "#2eb82e"
                            : colors.success,
                    color: "white",
                    fontWeight: 900,
                    fontSize: "11px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
                    textTransform: "uppercase",
                  }}
                >
<<<<<<< HEAD
<<<<<<< HEAD
>>>>>>> 33c16d9 (fix/overflow text on image select)
=======
>>>>>>> 3efa854 (feat/able to select previews images to view it)
=======
>>>>>>> 0b41161 (feat/json history presistance)
                  {isDamaged ? "STATUS: DAMAGE_DETECTED" : "STATUS: CLEAR"}
>>>>>>> 9dcb5ac (feat: lift damage monitor state to App for persistence)
=======
                  {isDamaged
                    ? `STATUS: ${maxSeverity}_DAMAGE`
                    : "STATUS: CLEAR"}
>>>>>>> 71e9970 (feat/improve json output from analysing, close issue #154)
                </div>
              )}
            </div>
          </div>
        </div>
<<<<<<< HEAD
 
        {/* RIGHT COLUMN */}
=======

<<<<<<< HEAD
>>>>>>> 9dcb5ac (feat: lift damage monitor state to App for persistence)
        <div className="column">
=======
        {/* --- COLUMN 3: TELEMETRY (HIDDEN ON EXPAND) --- */}
        <div
          className="column"
          style={{
            display: historyExpanded ? "none" : "flex",
            opacity: historyExpanded ? 0 : 1,
            transition: "opacity 0.3s",
          }}
        >
>>>>>>> 6cc627c (feat: more past images, able to expand the gallery. Close issue #152)
          <div className="panel panel-fill">
            <span className="panel-label">Telemetric Data (JSON)</span>
            <pre className="json-display">
              {(() => {
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
                if (imageResult) return JSON.stringify(imageResult.result, null, 2);
<<<<<<< HEAD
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
=======
=======
                if (imageResult)
                  return JSON.stringify(imageResult.result, null, 2);
>>>>>>> 33c16d9 (fix/overflow text on image select)
=======
                if (imageResult) return JSON.stringify(imageResult.result, null, 2);
>>>>>>> 3efa854 (feat/able to select previews images to view it)
=======
                if (imageResult?.result)
                  return JSON.stringify(imageResult.result, null, 2);
>>>>>>> 0b41161 (feat/json history presistance)
                if (status) return JSON.stringify(status, null, 2);
                return "// Initialize inference to stream data...";
              })()}
            </pre>
            <div
              className="metrics-panel"
              style={{
                backgroundColor: "rgba(20, 26, 40, 0.8)",
                padding: "15px",
                borderRadius: "8px",
                color: "#e0e0e0",
                fontFamily: "monospace",
              }}
            >
              <h3
                style={{
                  margin: "0 0 10px 0",
                  fontSize: "14px",
                  color: "#4f6ef7",
                }}
              >
                METRICS
              </h3>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  textAlign: "left",
                }}
              >
                <thead>
                  <tr
                    style={{
                      borderBottom: "1px solid #333",
                      fontSize: "11px",
                      color: "#888",
                    }}
                  >
                    <th style={{ paddingBottom: "5px" }}>Metric</th>
                    <th style={{ paddingBottom: "5px" }}>Score</th>
                  </tr>
                </thead>
                <tbody style={{ fontSize: "13px" }}>
                  <tr>
                    <td style={{ padding: "8px 0", color: "#aaa" }}>mAP@50</td>
                    <td
                      style={{
                        padding: "8px 0",
                        color: "#00ffaa",
                        fontWeight: "bold",
                      }}
                    >
                      75.2%
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: "8px 0", color: "#aaa" }}>
                      Precision
                    </td>
                    <td
                      style={{
                        padding: "8px 0",
                        color: "#00ffaa",
                        fontWeight: "bold",
                      }}
                    >
                      81.0%
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: "8px 0", color: "#aaa" }}>Recall</td>
                    <td
                      style={{
                        padding: "8px 0",
                        color: "#00ffaa",
                        fontWeight: "bold",
                      }}
                    >
                      67.9%
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: "8px 0", color: "#aaa" }}>
                      F1 Score
                    </td>
                    <td
                      style={{
                        padding: "8px 0",
                        color: "#00ffaa",
                        fontWeight: "bold",
                      }}
                    >
                      73.9%
                    </td>
                  </tr>
                </tbody>
              </table>
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
              <div style={{ fontSize: "10px", marginTop: "15px", color: "#666", borderTop: "1px solid #333", paddingTop: "8px" }}>
>>>>>>> 9dcb5ac (feat: lift damage monitor state to App for persistence)
=======
=======
>>>>>>> 0b41161 (feat/json history presistance)
              <div
                style={{
                  fontSize: "10px",
                  marginTop: "15px",
                  color: "#666",
                  borderTop: "1px solid #333",
                  paddingTop: "8px",
                }}
              >
<<<<<<< HEAD
>>>>>>> 33c16d9 (fix/overflow text on image select)
=======
              <div style={{ fontSize: "10px", marginTop: "15px", color: "#666", borderTop: "1px solid #333", paddingTop: "8px" }}>
>>>>>>> 3efa854 (feat/able to select previews images to view it)
=======
>>>>>>> 0b41161 (feat/json history presistance)
                ENGINE_INFO: RF-DETR Multi-Class v4.2 [28 Classes]
              </div>
            </div>
          </div>
        </div>
 
      </div>
    </div>
  );
}
