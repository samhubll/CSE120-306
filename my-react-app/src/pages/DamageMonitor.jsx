import { useEffect, useState } from "react";

// Sub-component for the History Grid
function HistorySection({ colors }) {
  const [history, setHistory] = useState([]);

  const fetchHistory = async () => {
    try {
      const response = await fetch("/api/history");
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
                src={`http://127.0.0.1:5000/history_images/${fileName}`}
                alt={`Recent ${index}`}
              />
            </div>
          ))
        : // Placeholder boxes if no history exists yet
          Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="history-item" style={{ opacity: 0.2 }}>
              <div style={{ fontSize: "10px", color: colors.subText }}>
                Empty
              </div>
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
          flex: 1;
          min-height: 0;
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
        .panel-fill { flex: 1; min-height: 0; overflow: hidden; }
        
        .label { font-size: 11px; font-weight: 800; color: ${colors.subText}; text-transform: uppercase; margin-bottom: 16px; display: block; letter-spacing: 1px; }
        
        /* History Items */
        .history-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .history-item { 
          aspect-ratio: 1; 
          background: #000; 
          border: 1px solid ${colors.grid}; 
          border-radius: 8px; 
          overflow: hidden; 
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .history-item img { width: 100%; height: 100%; object-fit: cover; }

        .mode-toggle { display: flex; background: ${colors.pageBg}; padding: 4px; border-radius: 10px; margin-bottom: 20px; border: 1px solid ${colors.grid}; }
        .mode-btn { flex: 1; border: none; padding: 10px; border-radius: 7px; cursor: pointer; font-weight: 700; font-size: 11px; color: ${colors.subText}; background: transparent; transition: 0.2s; }
        .mode-btn.active { background: ${colors.cardBg}; color: ${colors.accent}; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }

        .upload-zone { 
          border: 2px dashed ${colors.grid}; border-radius: 12px; padding: 20px; margin-bottom: 7px; text-align: center; cursor: pointer; transition: 0.3s; background: ${colors.pageBg}50; overflow: hidden; display: flex; flex-direction: column; align-items: center; justify-content: center;
        }
        .upload-zone:hover { border-color: ${colors.accent}; background: ${colors.accent}05; }

        .preview-content { 
          flex: 1; background: #000; border-radius: 8px; position: relative; overflow: hidden; border: 1px solid ${colors.grid}; min-height: 0; display: flex; align-items: center; justify-content: center;
        }

        .json-display { 
          flex: 1; background: #000; color: ${colors.success}; padding: 20px; border-radius: 8px; font-family: 'Monaco', monospace; font-size: 11px; overflow-y: auto; overflow-x: hidden; white-space: pre-wrap; word-break: break-all; border: 1px solid ${colors.grid};
        }

        .run-btn {
          width: 100%; background: ${colors.accent}; color: white; border: none; padding: 16px; border-radius: 10px; font-weight: 800; cursor: pointer; margin-top: 1vh; transition: 0.2s;
        }
        .run-btn:hover { filter: brightness(1.1); }
        .run-btn:disabled { opacity: 0.4; cursor: not-allowed; }
      `}</style>

      <header style={{ marginBottom: "20px" }}>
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
        </h1>
      </header>

      <div className="main-layout">
        {/* LEFT COLUMN */}
        <div className="column">
          <div className="panel" style={{ minHeight: "300px" }}>
            <span className="label">Recent Detections</span>
            <HistorySection colors={colors} key={refreshHistory} />
          </div>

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
              <div style={{ fontSize: "12px", fontWeight: 700 }}>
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
          </div>
        </div>

        {/* MIDDLE COLUMN */}
        <div className="column">
          <div className="panel panel-fill">
            <span className="label">Primary Viewport</span>
            <div className="preview-content">
              {!imageFile && !liveUrl && (
                <span style={{ color: colors.subText }}>
                  SYSTEM_READY: Awaiting Input...
                </span>
              )}
              {mode === "image" && imageFile && (
                <img
                  src={
                    imageResult
                      ? `/history_images/${imageResult.result.annotated_image_name}`
                      : URL.createObjectURL(imageFile)
                  }
                  alt="Preview"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover", // keeps aspect ratio
                    backgroundColor: "black",
                  }}
                />
              )}{" "}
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
                <div
                  style={{
                    position: "absolute",
                    bottom: "20px",
                    right: "20px",
                    padding: "8px 16px",
                    borderRadius: "6px",
                    backgroundColor: isDamaged ? colors.danger : colors.success,
                    color: "white",
                    fontWeight: 900,
                    fontSize: "11px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
                  }}
                >
                  {isDamaged ? "STATUS: DAMAGE_DETECTED" : "STATUS: CLEAR"}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="column">
          <div className="panel panel-fill">
            <span className="label">Telemetric Data (JSON)</span>
            <pre className="json-display">
              {(() => {
                if (imageResult)
                  return JSON.stringify(imageResult.result, null, 2);
                if (status) return JSON.stringify(status, null, 2);
                return "// Initialize inference to stream data...";
              })()}
            </pre>
              <div
                style={{
                  fontSize: "9px",
                  color: colors.subText,
                  fontWeight: 800,
                }}
              ></div>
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

                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    marginBottom: "10px",
                    fontSize: "12px",
                  }}
                >
                  <span style={{ color: "#aaa" }}>Valid Set:</span>
                  <span style={{ color: "#fff" }}>External</span>
                </div>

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
                      <td style={{ padding: "8px 0", color: "#aaa" }}>
                        mAP@50
                      </td>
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
                      <td style={{ padding: "8px 0", color: "#aaa" }}>
                        Recall
                      </td>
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

                <div
                  style={{
                    fontSize: "10px",
                    marginTop: "15px",
                    color: "#666",
                    borderTop: "1px solid #333",
                    paddingTop: "8px",
                  }}
                >
                  ENGINE_INFO: RF-DETR Multi-Class v4.2 [28 Classes]
                </div>
              </div>
          </div>
        </div>
      </div>
    </div>
  );
}
