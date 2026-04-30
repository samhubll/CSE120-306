<<<<<<< HEAD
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
=======
import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell 
} from 'recharts';
import './styles/DamageLogs.css';
>>>>>>> 9f456a9 (Working Reports Page and updated styling)

export default function DamageLogPage({ darkMode }) {
  const navigate = useNavigate();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [severityFilter, setSeverityFilter] = useState("All");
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
    license_plate: "",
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

<<<<<<< HEAD
        // if (severityFilter === 'All') return true;
        if (severityFilter === "Damaged") return log.damaged;
        if (severityFilter === "No Damage") return !log.damaged;
=======
        if (severityFilter === 'Damaged') return log.damaged;
        if (severityFilter === 'No Damage') return !log.damaged;
>>>>>>> 9f456a9 (Working Reports Page and updated styling)

        if (startDate || endDate) {
          const logDate = new Date(log.timestamp);
          if (startDate && logDate < new Date(startDate)) return false;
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

<<<<<<< HEAD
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

    const fd = new FormData(e.target); // 🔥 includes file automatically

    try {
      const res = await fetch("/api/damage-logs", {
        method: "POST",
        credentials: "include",
        body: fd, // ❗ NO headers here
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.message || `Server error: ${res.status}`);
        return;
      }

      const created = await res.json();
      setLogs((cur) => [created, ...cur]);
      setShowAddModal(false);
      showToast("Manual record added successfully!");
    } catch (err) {
      alert("Could not connect to server.");
      console.error(err);
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();

    if (!reportModalLog) {
      showToast("No log selected for report", "error");
      return;
    }

    const payload = {
      // Using ?. ensures that if reportModalLog is null, it returns undefined instead of crashing
      trailer_number: reportModalLog?.trailer_number || "N/A",
      license_plate: reportForm.license_plate, // From your new state
      damage_type: reportModalLog?.damage_type || "Unknown",
      severity: reportModalLog?.severity || "Moderate",
      inspector: reportForm.inspector,
      notes: reportForm.notes,
      action_taken: reportForm.action_taken,
      // Image is optional
      image_filename: reportModalLog?.image_filename || null,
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
      setReportForm({
        inspector: "",
        notes: "",
        action_taken: "",
        license_plate: "",
      });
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
=======
  // Navigate to reports page and pass the log as state
  const handleGenerateReport = async (e, log) => {
    e.stopPropagation();

    try {
      await fetch(`/api/damage-logs/${log.id}/report`, {
        method: 'PATCH',
        credentials: 'include',
      });
      setLogs(cur => cur.map(l => l.id === log.id ? { ...l, report: true } : l));
    } catch (err) {
      console.error('Failed to mark as reported:', err);
    }

    navigate('/reports-page', { state: { newReport: log } });
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);

    const payload = {
      trailer_number: fd.get('trailer_number'),
      damage_type:    fd.get('damage_type'),
      damaged:        fd.get('damaged') === 'true',
      confidence:     parseFloat(fd.get('confidence')) || 1.0,
    };

    try {
      const res = await fetch('/api/damage-logs', {
        method:      'POST',
        credentials: 'include',
        headers:     { 'Content-Type': 'application/json' },
        body:        JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.message || `Server error: ${res.status}`);
        return;
      }

      const created = await res.json();
      setLogs(cur => [created, ...cur]);
      setShowAddModal(false);
    } catch (err) {
      alert('Could not connect to server. Record was not saved.');
      console.error(err);
    }
  };

  if (loading) return <div style={{ padding: 40, color: colors.text }}>Loading damage logs...</div>;
  if (error)   return <div style={{ padding: 40, color: '#ef4444' }}>{error}</div>;
>>>>>>> 9f456a9 (Working Reports Page and updated styling)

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
            <div className="badge">TOTAL LOGS: {logs.length}</div>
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
<<<<<<< HEAD
            <select
              className="filter-input type"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
            >
=======
            <select className="filter-input type" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
>>>>>>> 9f456a9 (Working Reports Page and updated styling)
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
<<<<<<< HEAD
                  {new Date(log.timestamp).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
=======
                  {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
>>>>>>> 9f456a9 (Working Reports Page and updated styling)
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
                      <img src={`/uploads/${log.image_filename}`} />
                    )}
                  </div>

                  <div className="btn-group">
<<<<<<< HEAD
                    <button
                      className="action-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setReportModalLog(log);
                      }}
=======
                    {/* Navigates to Reports page with this log's data */}
                    <button
                      className="action-btn"
                      onClick={(e) => handleGenerateReport(e, log)}
>>>>>>> 9f456a9 (Working Reports Page and updated styling)
                    >
                      Generate Report
                    </button>
                    <button
<<<<<<< HEAD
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
=======
                      className={`action-btn-outline ${log.isArchived ? 'unarchived' : 'archived'}`}
                      onClick={(e) => handleArchive(e, log.id)}
                    >
                      {log.isArchived ? 'Unarchive' : 'Archive'} Record
>>>>>>> 9f456a9 (Working Reports Page and updated styling)
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {showAddModal && (
        <div
          className="modal-overlay"
          onMouseDown={(e) => {
            // only close if user STARTS click on overlay
            if (e.target === e.currentTarget) {
              setShowAddModal(false);
            }
          }}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Add Manual Record</h2>
            <p className="modal-subtitle">
              Manually log a damage incident to the system.
            </p>

            <form onSubmit={handleAddSubmit} className="modal-form">
              <div className="modal-field">
                <label className="modal-label">TRAILER NUMBER</label>
                <input name="trailer_number" className="modal-input" required />
              </div>

              <div className="modal-field">
                <label className="modal-label">DAMAGE TYPE</label>
                <input name="damage_type" className="modal-input" required />
              </div>

              <div className="modal-field">
<<<<<<< HEAD
                <label className="modal-label">DAMAGED?</label>
                <select name="damaged" className="modal-input" required>
=======
                <label className="modal-label">CONFIDENCE (0–1)</label>
                <input className="modal-input" name="confidence" type="number" placeholder="1.0" step="0.01" min="0" max="1" />
              </div>
 
              <div className="modal-field">
                <label className="modal-label">STATUS</label>
                <select className="modal-input" name="damaged">
>>>>>>> 9f456a9 (Working Reports Page and updated styling)
                  <option value="true">Damaged</option>
                  <option value="false">No Damage</option>
                </select>
              </div>

              <div className="modal-field">
                <label className="modal-label">CONFIDENCE</label>
                <input
                  name="confidence"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  className="modal-input"
                />
              </div>

              <div className="modal-field">
                <label className="modal-label">UPLOAD IMAGE</label>
                <input
                  type="file"
                  name="image"
                  accept="image/*"
                  className="modal-input"
                />
              </div>

              <div className="modal-actions">
                <button type="submit" className="action-btn">
                  Save Record
                </button>
                <button
                  type="button"
                  className="action-btn-outline danger"
                  onClick={() => setShowAddModal(false)}
                >
                  Discard
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {reportModalLog && (
        <div
          className="modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setReportModalLog(null);
            }
          }}
        >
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
              {/* NEW: LICENSE PLATE FIELD */}
              <div className="modal-field">
                <label className={`modal-label ${darkMode ? "" : "light"}`}>
                  LICENSE PLATE NUMBER
                </label>
                <input
                  className={`modal-input ${darkMode ? "" : "light"}`}
                  name="license_plate"
                  placeholder="e.g. ABC-1234"
                  value={reportForm.license_plate || ""}
                  onChange={(e) =>
                    setReportForm({
                      ...reportForm,
                      license_plate: e.target.value,
                    })
                  }
                  required
                />
              </div>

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
                  required
                >
                  <option value="" disabled>
                    Select Action...
                  </option>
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
                  placeholder="Describe findings or specific location of damage..."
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