import { useEffect, useState } from "react";
import "./styles/DamageMonitor.css";

export default function DamageMonitor() {
  const [mode, setMode] = useState("video");

  const [imageFile, setImageFile] = useState(null);
  const [videoFile, setVideoFile] = useState(null);

  const [imageResult, setImageResult] = useState(null);
  const [videoResult, setVideoResult] = useState(null);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [jobId, setJobId] = useState(null);
  const [liveUrl, setLiveUrl] = useState("");
  const [status, setStatus] = useState(null);

  const handleAnalyzeImage = async () => {
    if (!imageFile) {
      setError("Please select an image first.");
      return;
    }

    setLoading(true);
    setError("");
    setImageResult(null);
    setVideoResult(null);
    setJobId(null);
    setLiveUrl("");
    setStatus(null);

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
      } else {
        setError(data.message || "Image analysis failed");
      }
    } catch (err) {
      setError("Could not connect to server");
      console.error("Analyze image error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeVideo = async () => {
    if (!videoFile) {
      setError("Please select a video first.");
      return;
    }

    setLoading(true);
    setError("");
    setImageResult(null);
    setVideoResult(null);
    setJobId(null);
    setLiveUrl("");
    setStatus(null);

    const formData = new FormData();
    formData.append("video", videoFile);

    try {
      const response = await fetch("/api/analyze-video", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const text = await response.text();

      let data;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(`Server returned non-JSON response: ${text}`);
      }

      if (response.ok && data.success) {
        setJobId(data.job_id);
        setLiveUrl(data.live_url);
      } else {
        setError(data.message || "Video analysis failed");
      }
    } catch (err) {
      setError(err.message || "Could not connect to server");
      console.error("Analyze video error:", err);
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

            if (data.summary) {
              setVideoResult({
                run_id: data.run_id,
                summary: data.summary,
              });
            }

            if (data.error) {
              setError(data.error);
            }
          }
        }
      } catch (err) {
        console.error("Polling error:", err);
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [jobId]);

  const imageDamaged = imageResult?.result?.damage_detected;
  const videoDamaged = (videoResult?.summary?.damaged || 0) > 0;

  const showBanner = !!imageResult || !!videoResult;
  const bannerIsDamage = imageResult ? imageDamaged : videoDamaged;

  return (
<<<<<<< HEAD
    <div>
      <h1>Damage Monitor</h1>
 
      <input
        type="file"
        accept="image/*"
        onChange={(e) => setFile(e.target.files[0])}
      />
 
      <button onClick={handleAnalyze} disabled={loading}>
        {loading ? "Analyzing..." : "Analyze Image"}
      </button>
 
      {error && <p style={{ color: "red" }}>{error}</p>}
 
      {result && (
        <div>
          <h2>Results</h2>
          
          <p>
=======
    <div className="page" style={{ paddingTop: showBanner ? "90px" : "0" }}>
      {showBanner && (
        <div className={`dm-banner ${bannerIsDamage ? "dm-banner--damage" : "dm-banner--clear"}`}>
          <span className="dm-banner__icon">{bannerIsDamage ? "⚠" : "✓"}</span>
          <span className="dm-banner__text">
            {bannerIsDamage ? "DAMAGE DETECTED" : "NO DAMAGE DETECTED"}
          </span>
        </div>
      )}

      <h1 className="page__title">Damage Monitor</h1>
      <p className="page__subtitle">ANALYZE IMAGES OR VIDEOS FOR DAMAGE</p>

      <div className="dm-card">
        <div style={{ display: "flex", gap: "10px", marginBottom: "16px" }}>
          <button
            className="dm-btn"
            type="button"
            onClick={() => {
              setMode("image");
              setError("");
            }}
            style={{
              opacity: mode === "image" ? 1 : 0.7,
              border: mode === "image" ? "2px solid #044FA3" : "none",
            }}
          >
            Image
          </button>

          <button
            className="dm-btn"
            type="button"
            onClick={() => {
              setMode("video");
              setError("");
            }}
            style={{
              opacity: mode === "video" ? 1 : 0.7,
              border: mode === "video" ? "2px solid #044FA3" : "none",
            }}
          >
            Video
          </button>
        </div>

        {mode === "image" ? (
          <>
            <input
              className="dm-file-input"
              type="file"
              accept="image/*"
              onChange={(e) => setImageFile(e.target.files[0])}
            />

            <button
              className="dm-btn"
              onClick={handleAnalyzeImage}
              disabled={loading}
            >
              {loading ? "Analyzing..." : "Analyze Image"}
            </button>
          </>
        ) : (
          <>
            <input
              className="dm-file-input"
              type="file"
              accept="video/*"
              onChange={(e) => setVideoFile(e.target.files[0])}
            />

            <button
              className="dm-btn"
              onClick={handleAnalyzeVideo}
              disabled={loading}
            >
              {loading ? "Uploading..." : "Analyze Video"}
            </button>
          </>
        )}

        {error && <p className="dm-error">{error}</p>}
      </div>

      {mode === "video" && liveUrl && (
        <div className="dm-card">
          <h2 className="dm-section-title">Live Processing Preview</h2>
          <img
            src={liveUrl}
            alt="Live processing preview"
            style={{ width: "100%", maxWidth: "1000px", borderRadius: "8px" }}
          />
          {status && !status.processing_done && <p>Processing video...</p>}
        </div>
      )}

      {imageResult && (
        <div className="dm-card">
          <h2 className="dm-section-title">Image Results</h2>
          <p className="dm-result-status">
>>>>>>> bbd43a297cfcc42a2d16992fec7bb78b560e8a5d
            Damage detected:{" "}
            <span className={imageDamaged ? "dm-status--yes" : "dm-status--no"}>
              {imageDamaged ? "Yes" : "No"}
            </span>
          </p>

          <h3 className="dm-section-subtitle">Damage Predictions</h3>
          <pre className="dm-pre">
            {JSON.stringify(imageResult.result.damage_predictions, null, 2)}
          </pre>

          <h3 className="dm-section-subtitle">License / Trailer Predictions</h3>
          <pre className="dm-pre">
            {JSON.stringify(imageResult.result.license_predictions, null, 2)}
          </pre>
        </div>
      )}
      

      {videoResult && (
        <div className="dm-card">
          <h2 className="dm-section-title">Video Results</h2>
          <p><strong>Run ID:</strong> {videoResult.run_id}</p>
          <p><strong>Saved Samples:</strong> {videoResult.summary.saved_samples}</p>
          <p><strong>Damaged:</strong> {videoResult.summary.damaged}</p>
          <p><strong>Clean:</strong> {videoResult.summary.clean}</p>
          <p><strong>Truck Count:</strong> {videoResult.summary.truck_count}</p>
        </div>
      )}
    </div>
  );
}