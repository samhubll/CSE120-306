import { useState } from "react";
import "./styles/DamageMonitor.css";

export default function DamageMonitor() {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    if (!file) {
      setError("Please select an image first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    const formData = new FormData();
    formData.append("image", file);

    try {
      const response = await fetch("/api/analyze-image", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setResult(data);
      } else {
        setError(data.message || "Analysis failed");
      }
    } catch (err) {
      setError("Could not connect to server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <h1 className="page__title">Damage Monitor</h1>
      <p className="page__subtitle">UPLOAD AN IMAGE TO ANALYZE FOR DAMAGE</p>

      <div className="dm-card">
        <input
          className="dm-file-input"
          type="file"
          accept="image/*"
          onChange={(e) => setFile(e.target.files[0])}
        />

        <button
          className="dm-btn"
          onClick={handleAnalyze}
          disabled={loading}
        >
          {loading ? "Analyzing..." : "Analyze Image"}
        </button>

        {error && <p className="dm-error">{error}</p>}
      </div>

      {result && (
        <div className="dm-card">
          <h2 className="dm-section-title">Results</h2>
          <p className="dm-result-status">
            Damage detected:{" "}
            <span className={result.result.damage_detected ? "dm-status--yes" : "dm-status--no"}>
              {result.result.damage_detected ? "Yes" : "No"}
            </span>
          </p>

          <h3 className="dm-section-subtitle">Damage Predictions</h3>
          <pre className="dm-pre">{JSON.stringify(result.result.damage_predictions, null, 2)}</pre>

          <h3 className="dm-section-subtitle">License / Trailer Predictions</h3>
          <pre className="dm-pre">{JSON.stringify(result.result.license_predictions, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}