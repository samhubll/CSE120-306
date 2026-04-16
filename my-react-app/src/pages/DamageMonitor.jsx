import { useEffect, useState } from "react";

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

  const MAX_FILE_SIZE = 50 * 1024 * 1024;

  // --- API Handlers (Logic untouched) ---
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

  const colors = {
    pageBg: darkMode ? "#0f172a" : "#f8fafc",
    cardBg: darkMode ? "#1e293b" : "#ffffff",
    text: darkMode ? "#f8fafc" : "#1e293b",
    subText: darkMode ? "#94a3b8" : "#64748b",
    grid: darkMode ? "#334155" : "#e2e8f0",
    accent: "#6366f1",
    danger: "#ef4444",
    success: "#10b981",
  };

  const isDamaged =
    imageResult?.result?.damage_detected ??
    videoResult?.summary?.damage_detected ??
    false;

  return (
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
      <style>{`
        .main-layout {
          display: grid;
          grid-template-columns: 300px 1fr 380px;
          gap: 20px;
          flex: 1; /* This makes the grid fill the remaining screen height */
          min-height: 0; /* Prevents grid from expanding past viewport */
        }
        .column {
          display: flex;
          flex-direction: column;
          gap: 20px;
          height: 100%;
          min-height: 0;
        }
        .panel { 
          background: ${colors.cardBg}; 
          border: 1px solid ${colors.grid}; 
          border-radius: 12px; 
          padding: 24px; 
          display: flex;
          flex-direction: column;
        }
        .panel-fill { flex: 1; min-height: 0; overflow: hidden; } /* Makes panel stretch to bottom */
        
        .label { font-size: 12px; font-weight: 800; color: ${colors.subText}; text-transform: uppercase; margin-bottom: 16px; display: block; letter-spacing: 0.5px; }
        
        /* History Items */
        .history-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .history-item { aspect-ratio: 1; background: ${colors.pageBg}; border: 1px solid ${colors.grid}; border-radius: 8px; opacity: 0.5; }

        /* Mode Toggle Style Fix */
        .mode-toggle { display: flex; background: ${colors.pageBg}; padding: 4px; border-radius: 10px; margin-bottom: 20px; border: 1px solid ${colors.grid}; }
        .mode-btn { flex: 1; border: none; padding: 10px; border-radius: 7px; cursor: pointer; font-weight: 700; font-size: 11px; color: ${colors.subText}; background: transparent; transition: 0.2s; }
        .mode-btn.active { background: ${colors.cardBg}; color: ${colors.accent}; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }

        /* Upload Box Style Fix */
        .upload-zone { 
          border: 2px dashed ${colors.grid}; border-radius: 12px; padding: 10px; margin-bottom: 7px; text-align: center; cursor: pointer; transition: 0.3s; background: ${colors.pageBg}50;
        }
        .upload-zone:hover { border-color: ${colors.accent}; background: ${colors.accent}05; }

        /* Preview Area */
        .preview-content { 
          flex: 1; 
          background: #000; 
          border-radius: 8px; 
          position: relative; /* Anchor for the absolute image */
          overflow: hidden; 
          border: 1px solid ${colors.grid};
          min-height: 0; /* Keeps it from expanding */
          display: flex;
          align-items: center;
          justify-content: center;
        }

        /* JSON Fix: No horizontal overflow */
        .json-display { 
          flex: 1; background: #000; color: ${colors.success}; padding: 20px; border-radius: 8px; 
          font-family: 'Monaco', 'Consolas', monospace; font-size: 12px; 
          overflow-y: auto; overflow-x: hidden; /* Fix horizontal overflow */
          white-space: pre-wrap; /* Wrap lines */
          word-break: break-all;
          border: 1px solid ${colors.grid};
        }

        .run-btn {
          width: 100%; background: ${colors.accent}; color: white; border: none; padding: 16px; border-radius: 10px; 
          font-weight: 800; cursor: pointer; margin-top: auto; transition: 0.2s;
        }
        .run-btn:hover { filter: brightness(1.1); }
        .run-btn:disabled { opacity: 0.4; cursor: not-allowed; }
      `}</style>

      <header style={{ marginBottom: "20px" }}>
        <h1 style={{ margin: 0, fontSize: "2rem", fontWeight: 900 }}>
          Damage Monitor Interface
        </h1>
      </header>

      <div className="main-layout">
        {/* LEFT COLUMN */}
        <div className="column">
          <div className="panel" style={{ height: "280px" }}>
            <span className="label">History of Tests</span>
            <div className="history-grid">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="history-item" />
              ))}
            </div>
          </div>

          <div className="panel panel-fill">
            <span className="label">Analyze Data</span>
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
              <div style={{ fontSize: "32px", marginBottom: "12px" }}>
                {mode === "image" ? "🖼️" : "📽️"}
              </div>
              <div style={{ fontSize: "13px", fontWeight: 700 }}>
                {(mode === "image" ? imageFile?.name : videoFile?.name) ||
                  `Drop ${mode} here`}
              </div>
              <div
                style={{
                  fontSize: "11px",
                  color: colors.subText,
                  marginTop: "8px",
                }}
              >
                Click to select local file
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
                    fontSize: "12px",
                    textAlign: "center",
                    marginBottom: "10px",
                    fontWeight: 600,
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
                {loading ? "PROCESSING..." : "RUN INFERENCE"}
              </button>
            </div>
          </div>
        </div>

        {/* MIDDLE COLUMN */}
        <div className="column">
          <div className="panel panel-fill">
            <span className="label">Image Preview</span>
            <div className="preview-content">
              {!imageFile && !liveUrl && (
                <span style={{ color: colors.subText }}>
                  Waiting for media input...
                </span>
              )}

              {mode === "image" && imageFile && (
                <img
                  src={URL.createObjectURL(imageFile)}
                  alt="Preview"
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0, // Added
                    bottom: 0, // Added
                    margin: "auto", // Added - this does the centering heavy lifting
                    width: "100%", // Ensures it doesn't overflow
                    height: "100%", // Ensures it doesn't overflow
                    objectFit: "contain",
                  }}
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

              {/* Status Overlay */}
              {(imageResult || status?.processing_done) && (
                <div
                  style={{
                    position: "absolute",
                    zIndex: 10,
                    bottom: "20px",
                    right: "20px",
                    padding: "10px 20px",
                    borderRadius: "8px",
                    backgroundColor: isDamaged ? colors.danger : colors.success,
                    color: "white",
                    fontWeight: 900,
                    fontSize: "12px",
                    boxShadow: "0 4px 15px rgba(0,0,0,0.3)",
                  }}
                >
                  {isDamaged ? "DAMAGE DETECTED" : "NO DAMAGE FOUND"}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="column">
          <div className="panel panel-fill">
            <span className="label">Inference JSON</span>
            <pre className="json-display">
              {(() => {
                try {
                  if (imageResult)
                    return JSON.stringify(imageResult.result, null, 2);
                  if (status) return JSON.stringify(status, null, 2);
                  return "// Inference data will appear here...";
                } catch (err) {
                  return "Error displaying JSON";
                }
              })()}
            </pre>
            <div
              style={{
                marginTop: "15px",
                padding: "15px",
                background: colors.pageBg,
                borderRadius: "8px",
                border: `1px solid ${colors.grid}`,
              }}
            >
              <div
                style={{
                  fontSize: "10px",
                  color: colors.subText,
                  fontWeight: 800,
                }}
              >
                MODEL INFO
              </div>
              <div style={{ fontSize: "12px", marginTop: "4px" }}>
                RF-DETR Object Detection v4.2
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
