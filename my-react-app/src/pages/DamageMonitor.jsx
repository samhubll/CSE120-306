import { useState } from "react";
 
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
        body: formData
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
            Damage detected:{" "}
            {result.result.damage_detected ? "Yes" : "No"}
          </p>
 
          <h3>Damage Predictions</h3>
          <pre>{JSON.stringify(result.result.damage_predictions, null, 2)}</pre>
 
          <h3>License / Trailer Predictions</h3>
          <pre>{JSON.stringify(result.result.license_predictions, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}