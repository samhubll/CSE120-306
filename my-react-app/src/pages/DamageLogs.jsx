import React, { useState, useMemo, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import "./styles/DamageLogs.css";

export default function DamageLogPage({ darkMode }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [severityFilter, setSeverityFilter] = useState("All");
  const [reportModalLog, setReportModalLog] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [notification, setNotification] = useState({
    show: false,
    message: "",
    type: "",
  });

  const showToast = (message, type = "success") => {
    setNotification({ show: true, message, type });
    setTimeout(
      () => setNotification({ show: false, message: "", type: "" }),
      3000,
    );
  };

  const [reportForm, setReportForm] = useState({
    inspector: "",
    notes: "",
    action_taken: "",
  });

  useEffect(() => {
    fetch("api/damage-logs", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        if (data.logs) setLogs(data.logs);
        else setError(data.message || "Failed to load logs");
      })
      .catch(() => setError("Could not connect to server"))
      .finally(() => setLoading(false));
  }, []);

  const colors = useMemo(
    () => ({
      text: darkMode ? "#f8fafc" : "#1e293b",
      subText: darkMode ? "#94a3b8" : "#64748b",
      cardBg: darkMode ? "#1e293b" : "#ffffff",
      border: darkMode ? "#334155" : "#e2e8f0",
      accent: "#6366f1",
      bg: darkMode ? "#0f172a" : "#f8fafc",
      grid: darkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)",
    }),
    [darkMode],
  );

  const dailySummary = useMemo(() => {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const counts = {};
    logs.forEach((log) => {
      const day = days[new Date(log.timestamp + "Z").getDay()];
      counts[day] = (counts[day] || 0) + 1;
    });
    return days.map((day) => ({ day, count: counts[day] || 0 }));
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const priority = { Critical: 1, Moderate: 2, Minor: 3 };

    return logs
      .filter((log) => {
        if (severityFilter === "Archived") return log.isArchived;
        if (log.isArchived) return false;

        // if (severityFilter === 'All') return true;
        if (severityFilter === "Damaged") return log.damaged;
        if (severityFilter === "No Damage") return !log.damaged;

        if (startDate || endDate) {
          const logDate = new Date(log.timestamp);
          if (startDate && logDate < new Date(startDate)) return false;
          // if (endDate && logDate > endDate) return false;
          if (endDate) {
            const endOfDay = new Date(endDate);
            endOfDay.setHours(23, 59, 59, 999);
            if (logDate > endOfDay) return false;
          }
        }
        return true;
      })
      .sort((a, b) => (priority[a.type] ?? 99) - (priority[b.type] ?? 99));
  }, [logs, severityFilter, startDate, endDate]);

  const criticalCount = logs.filter((l) => l.damaged && !l.isArchived).length;
  const toggleExpand = (id) => setExpandedId(expandedId === id ? null : id);

  const handleArchive = (e, id) => {
    e.stopPropagation();
    setLogs((current) =>
      current.map((log) =>
        log.id === id ? { ...log, isArchived: !log.isArchived } : log,
      ),
    );
    if (expandedId === id) setExpandedId(null);
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();

    const confirmDelete = window.confirm(
      "Are you sure you want to delete this record?",
    );
    if (!confirmDelete) return;

    try {
      const res = await fetch(`/api/damage-logs/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.message || "Failed to delete");
        return;
      }

      // remove from UI
      setLogs((current) => current.filter((log) => log.id !== id));

      if (expandedId === id) setExpandedId(null);
    } catch (err) {
      console.error(err);
      alert("Could not connect to server");
    }
  };

  //manual record
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);

    //match existing db schema
    const payload = {
      trailer_number: fd.get("trailer_number"),
      damage_type: fd.get("damage_type"),
      damaged: fd.get("damaged") === "true",
      confidence: parseFloat(fd.get("confidence")) || 1.0,
      // uploaded_by:    fd.get('uploaded_by') || 'manual',
    };

    try {
      const res = await fetch("/api/damage-logs", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.message || `Server error: ${res.status}`);
        return;
      }

      const created = await res.json();
      setLogs((cur) => [created, ...cur]);
      setShowAddModal(false);
    } catch (err) {
      alert("Could not connect to server. Record was not saved.");
      console.error(err);
    }
    // setShowAddModal(false);
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();

    const payload = {
      trailer_number: reportModalLog.trailer_number,
      damage_type: reportModalLog.damage_type,
      severity: reportModalLog.damage_type,
      inspector: reportForm.inspector,
      notes: reportForm.notes,
      action_taken: reportForm.action_taken,
      image_filename: reportModalLog.image_filename,
    };

    try {
      const res = await fetch("http://127.0.0.1:5000/api/reports", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        showToast("Failed to save report", "error"); // <--- CHANGE HERE
        return;
      }

      // SUCCESS ACTIONS
      setReportModalLog(null);
      setReportForm({ inspector: "", notes: "", action_taken: "" });
      showToast("Report generated successfully!"); // <--- CHANGE HERE
    } catch (err) {
      console.error(err);
      showToast("Server error occurred", "error"); // <--- CHANGE HERE
    }
  };

  if (loading)
    return (
      <div style={{ padding: 40, color: colors.text }}>
        Loading damage logs...
      </div>
    );
  if (error)
    return <div style={{ padding: 40, color: "#ef4444" }}>{error}</div>;

  // const closeReport = () => setReportModalLog(null);

  return (
    <div className={`damage-page-container ${darkMode ? "dark" : ""}`}>
      <div className="header-area">
        <div className="title-section">
          <div>
            <h1>Damage Evidence Log</h1>
            <p className="subtext">
              Visual record of all structural anomalies detected
            </p>
          </div>
          <button
            className="action-btn manual-record"
            onClick={() => setShowAddModal(true)}
          >
            + Add Manual Record
          </button>
        </div>

        <div className="analytics-grid">
          <div className="glass-card">
            <span className="stat-label">DAMAGE DETECTED</span>
            <h2 className="stat-value">{criticalCount}</h2>
            <div className="badge">Total logs: {logs.length}</div>
          </div>

          <div className="glass-card chart-card">
            <span className="stat-label">INCIDENTS PER DAY</span>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailySummary}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke={colors.grid}
                  />
                  <XAxis
                    dataKey="day"
                    stroke={colors.text}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke={colors.text}
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    radius={[4, 4, 0, 0]}
                    fill={colors.accent}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="filter-header">
          {/* <h3>{severityFilter === 'Archived' ? 'Archived Records' : 'Chronological Feed'}</h3> */}

          <div className="date-range-group">
            <span className="filter-label">TIME PERIOD:</span>
            <input
              type="date"
              className="filter-input date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <span className="">to</span>
            <input
              type="date"
              className="filter-input date"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <div className="type-filter-group">
            <span className="filter-label"> TYPE:</span>
            <select
              className="filter-input type"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
            >
              <option value="All">All</option>
              <option value="Damaged">Damaged</option>
              <option value="No Damage">No Damage</option>
              <option value="Archived">Archived</option>
            </select>
          </div>
        </div>
      </div>

      <div className="scrollable-feed">
        {filteredLogs.map((log) => (
          <div
            key={log.id}
            className={`log-card ${expandedId === log.id ? "expanded" : ""} ${log.isArchived ? "archived" : ""}`}
            onClick={() => toggleExpand(log.id)}
          >
            <div className="log-row-main">
              <div className="log-time-block">
                <div className="date">
                  {new Date(log.timestamp).toLocaleDateString()}
                </div>
                <div className="time">
                  {new Date(log.timestamp).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
              <div className="log-info-block">
                <div className="trailer-num">
                  {log.trailer_number || "Unknown"}
                </div>
                <div className="damage-type">
                  {log.damage_type || "No Type"}
                </div>
              </div>
              <div className="log-status-block">
                <span
                  className={`status-tag ${log.damaged ? "is-damaged" : "is-clear"}`}
                >
                  {log.damaged ? "DAMAGED" : "CLEAR"}
                </span>
              </div>
            </div>

            {expandedId === log.id && (
              <div className="log-details-expanded">
                <div className="details-text">
                  <h4>Incident Analysis</h4>

                  <div className="details-text-info">
                    <p>
                      Confidence Score: {(log.confidence * 100).toFixed(1)}%
                    </p>
                    <p>Inspector ID: {log.uploaded_by}</p>
                    {log.image_filename && (
                      <img
                        src={`/api/uploads/${log.image_filename}`}
                        alt="Evidence"
                        className="evidence-img"
                      />
                    )}
                  </div>

                  <div className="btn-group">
                    <button
                      className="action-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setReportModalLog(log);
                      }}
                    >
                      Generate Report
                    </button>
                    <button
                      className={`action-btn-outline ${log.isArchived ? "unarchived" : "archived"}`}
                      onClick={(e) => handleArchive(e, log.id)}
                    >
                      {log.isArchived ? "Unarchive" : "Archive"} Record
                    </button>
                    <button
                      className="action-btn-outline danger"
                      onClick={(e) => handleDelete(e, log.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Add Manual Record</h2>
            <p className="modal-subtitle">
              Manually log a damage incident to the system.
            </p>

            <form onSubmit={handleReportSubmit} className="modal-form">
              <div className="modal-field">
                <label className="modal-label">INSPECTOR NAME</label>
                <input
                  className="modal-input" // <--- Ensure this class is here
                  name="inspector"
                  placeholder="e.g. John Doe"
                  value={reportForm.inspector}
                  onChange={(e) =>
                    setReportForm({ ...reportForm, inspector: e.target.value })
                  }
                  required
                />
              </div>

              <div className="modal-field">
                <label className="modal-label">ACTION TAKEN</label>
                <select
                  className="modal-input"
                  value={reportForm.action_taken}
                  onChange={(e) =>
                    setReportForm({
                      ...reportForm,
                      action_taken: e.target.value,
                    })
                  }
                >
                  <option value="" disabled>
                    Select an action...
                  </option>
                  <option value="Maintenance Scheduled">
                    Maintenance Scheduled
                  </option>
                  <option value="Repair Complete">Repair Complete</option>
                  <option value="Under Review">Under Review</option>
                </select>
              </div>

              <div className="modal-field">
                <label className="modal-label">ADDITIONAL NOTES</label>
                <textarea
                  className="modal-input modal-textarea"
                  placeholder="Describe the findings..."
                  value={reportForm.notes}
                  onChange={(e) =>
                    setReportForm({ ...reportForm, notes: e.target.value })
                  }
                />
              </div>

              <div className="modal-actions">
                <button type="submit" className="action-btn">
                  Save Report
                </button>
                <button
                  type="button"
                  className="action-btn-outline danger"
                  onClick={() => setReportModalLog(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {reportModalLog && (
        <div className="modal-overlay" onClick={() => setReportModalLog(null)}>
          {/* Apply 'light' class when darkMode is false */}
          <div
            className={`modal-card report-modal ${darkMode ? "" : "light"}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2 className="modal-title">Generate Incident Report</h2>
              <p className="modal-subtitle">
                Finalize documentation for Trailer{" "}
                <strong>{reportModalLog.trailer_number || "Unknown"}</strong>
              </p>
            </div>

            {/* Conditional color matching for the reference section */}
            <div
              className={`modal-reference-section ${darkMode ? "" : "light"}`}
            >
              <div className="ref-item">
                <span>Type:</span>{" "}
                <strong>{reportModalLog.damage_type || "N/A"}</strong>
              </div>
              <div className="ref-item">
                <span>Detected:</span>{" "}
                <strong>
                  {new Date(reportModalLog.timestamp).toLocaleString()}
                </strong>
              </div>
            </div>

            <form onSubmit={handleReportSubmit} className="modal-form">
              <div className="modal-field">
                <label className={`modal-label ${darkMode ? "" : "light"}`}>
                  INSPECTOR NAME
                </label>
                <input
                  className={`modal-input ${darkMode ? "" : "light"}`}
                  name="inspector"
                  placeholder="e.g. John Doe"
                  value={reportForm.inspector}
                  onChange={(e) =>
                    setReportForm({ ...reportForm, inspector: e.target.value })
                  }
                  required
                />
              </div>

              <div className="modal-field">
                <label className={`modal-label ${darkMode ? "" : "light"}`}>
                  ACTION TAKEN
                </label>
                <select
                  className={`modal-input ${darkMode ? "" : "light"}`}
                  name="action_taken"
                  value={reportForm.action_taken}
                  onChange={(e) =>
                    setReportForm({
                      ...reportForm,
                      action_taken: e.target.value,
                    })
                  }
                >
                  <option value="">Select Action...</option>
                  <option value="Maintenance Scheduled">
                    Maintenance Scheduled
                  </option>
                  <option value="Immediate Repair">Immediate Repair</option>
                  <option value="Flagged for Review">Flagged for Review</option>
                  <option value="False Positive">
                    Marked as False Positive
                  </option>
                </select>
              </div>

              <div className="modal-field">
                <label className={`modal-label ${darkMode ? "" : "light"}`}>
                  ADDITIONAL NOTES
                </label>
                <textarea
                  className={`modal-input modal-textarea ${darkMode ? "" : "light"}`}
                  name="notes"
                  placeholder="Describe the severity or specific location of damage..."
                  rows="4"
                  value={reportForm.notes}
                  onChange={(e) =>
                    setReportForm({ ...reportForm, notes: e.target.value })
                  }
                />
              </div>

              <div className="modal-actions">
                <button type="submit" className="action-btn">
                  Confirm & Save Report
                </button>
                <button
                  type="button"
                  className="action-btn-outline danger"
                  onClick={() => setReportModalLog(null)}
                >
                  Discard
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ADD THIS TOAST COMPONENT HERE */}
      {notification.show && (
        <div
          className={`toast-notification ${notification.type} ${darkMode ? "" : "light"}`}
        >
          <div className="toast-content">
            <span className="toast-icon">
              {notification.type === "success" ? "✓" : "✕"}
            </span>
            <p>{notification.message}</p>
          </div>
          <div className="toast-progress"></div>
        </div>
      )}
    </div>
  );
}
