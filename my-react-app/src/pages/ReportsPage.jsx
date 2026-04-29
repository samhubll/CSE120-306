import React, { useState, useMemo, useEffect } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import "./styles/ReportsPage.css";

export default function ReportsPage({ darkMode }) {
  const [severityFilter, setSeverityFilter] = useState("All Severity");
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [reports, setReports] = useState([]);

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

  const handleToggleComplete = async (id, currentStatus) => {
    const isCurrentlyCompleted = currentStatus === "Inspection Completed";
    const newStatus = isCurrentlyCompleted
      ? "Under Review"
      : "Inspection Completed";
    const endpoint = isCurrentlyCompleted ? "reopen" : "complete";

    try {
      const res = await fetch(
        `http://127.0.0.1:5000/api/reports/${id}/${endpoint}`,
        {
          method: "PATCH",
          credentials: "include",
        },
      );

      if (res.ok) {
        setReports(
          reports.map((r) =>
            r.id === id ? { ...r, action_taken: newStatus } : r,
          ),
        );

        showToast(
          isCurrentlyCompleted
            ? "Inspection Reopened"
            : "Inspection Completed! Congrats! 🎉",
          isCurrentlyCompleted ? "info" : "success",
        );
      }
    } catch (err) {
      console.error("Operation failed", err);
    }
  };

  useEffect(() => {
    fetch("http://127.0.0.1:5000/api/reports", {
      credentials: "include",
    })
      .then((r) => r.json())
      .then((data) => setReports(data))
      .catch(() => console.error("Failed to load reports"));
  }, []);

  const colors = {
    pageBg: darkMode ? "#0f172a" : "#f8fafc",
    cardBg: darkMode ? "#1e293b" : "#ffffff",
    text: darkMode ? "#f8fafc" : "#1e293b",
    subText: darkMode ? "#94a3b8" : "#64748b",
    grid: darkMode ? "#334155" : "#e2e8f0",
    accent: "#6366f1",
    danger: "#ef4444",
    critical: "#ef4444",
    moderate: "#f59e0b",
    minor: "#10b981",
  };

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const isCompleted = report.action_taken === "Inspection Completed";

      // 1. Severity/Status Filter
      // Note: Mapping severityFilter to report.type if that's what your DB uses
      const matchesSeverity =
        severityFilter === "Completed"
          ? isCompleted
          : !isCompleted &&
            (severityFilter === "All Severity" ||
              report.type === severityFilter || // Changed from report.severity
              report.severity === severityFilter);

      // 2. Date Filter Logic
      let matchesDate = true;
      if (startDate || endDate) {
        // Use report.date or report.timestamp depending on your API
        const reportDate = new Date(report.date || report.timestamp);

        if (startDate) {
          const s = new Date(startDate);
          s.setHours(0, 0, 0, 0);
          if (reportDate < s) matchesDate = false;
        }
        if (endDate) {
          const e = new Date(endDate);
          e.setHours(23, 59, 59, 999);
          if (reportDate > e) matchesDate = false;
        }
      }

      return matchesSeverity && matchesDate;
    });
  }, [reports, severityFilter, startDate, endDate]);

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this report?")) return;

    try {
      const res = await fetch(`http://127.0.0.1:5000/api/reports/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (res.ok) {
        setReports(reports.filter((r) => r.id !== id));
        showToast("Report permanently deleted", "error");
      }
    } catch (err) {
      console.error("Delete failed", err);
    }
  };

  return (
    <div
      className="reports-page"
      style={{
        "--pageBg": colors.pageBg,
        "--cardBg": colors.cardBg,
        "--text": colors.text,
        "--subText": colors.subText,
        "--grid": colors.grid,
        "--accent": colors.accent,
        "--danger": colors.danger,
      }}
    >
      {/* Header */}
      <div className="reports-header">
        <div>
          <h1 className="reports-title">Reports Archive</h1>
          <p className="reports-subtitle">
            Official documentation generated from damage logs.
          </p>
        </div>

        <div className="filter-bar">
          <DatePicker
            selected={startDate}
            onChange={(d) => setStartDate(d)}
            selectsStart
            startDate={startDate}
            endDate={endDate}
            placeholderText="Start Date"
            className="reports-datepicker-input"
          />

          <span className="reports-subtitle">→</span>

          <DatePicker
            selected={endDate}
            onChange={(d) => setEndDate(d)}
            selectsEnd
            startDate={startDate}
            endDate={endDate}
            minDate={startDate}
            placeholderText="End Date"
            className="reports-datepicker-input"
          />

          <div className="divider" />

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="custom-select"
          >
            <option value="All Severity">All Severity</option>
            <option value="Critical">Critical</option>
            <option value="Moderate">Moderate</option>
            <option value="Minor">Minor</option>
            <option value="Completed">Completed</option>
          </select>
        </div>
      </div>

      {/* Grid */}
      <div className="reports-grid">
        {filteredReports.length > 0 ? (
          filteredReports.map((report) => (
            <div key={report.id} className="report-card">
              {/* Image */}
              <div className="report-image-wrapper">
                <img src={report.img} alt="damage" className="report-image" />

                <div
                  className="severity-badge"
                  style={{
                    color: colors[report.type.toLowerCase()],
                  }}
                >
                  {report.type.toUpperCase()}
                </div>
              </div>

              {/* Content */}
              <div className="report-content">
                <div className="report-header-row">
                  <h3 className="report-plate">{report.plate}</h3>
                  <span className="report-date">
                    {new Date(report.date).toLocaleDateString()}
                  </span>
                </div>

                <div className="report-location">
                  LOCATION: {report.location.toUpperCase()}
                </div>

                <p className="report-desc">{report.desc}</p>

                <div className="button-row">
                  {report.action_taken === "Inspection Completed" ? (
                    <button
                      className="btn-reopen"
                      onClick={() =>
                        handleToggleComplete(report.id, report.action_taken)
                      }
                    >
                      Reopen Inspection
                    </button>
                  ) : (
                    <button
                      className="btn-inspection"
                      onClick={() =>
                        handleToggleComplete(report.id, report.action_taken)
                      }
                    >
                      Complete Inspection
                    </button>
                  )}

                  <button
                    className="btn-delete"
                    onClick={() => handleDelete(report.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="empty-state">
            <h2>No matching reports</h2>
            <p>Try adjusting your severity filter or date range.</p>

            <button
              className="clear-btn"
              onClick={() => {
                setStartDate(null);
                setEndDate(null);
                setSeverityFilter("All Severity");
              }}
            >
              Clear all filters
            </button>
          </div>
        )}
      </div>

      {/* Toast */}
      {notification.show && (
        <div
          className={`toast-notification ${notification.type} ${
            darkMode ? "" : "light"
          }`}
        >
          <div className="toast-content">
            <span className="toast-icon">
              {notification.type === "success" ? "✅" : "🗑️"}
            </span>
            <p>{notification.message}</p>
          </div>
          <div className="toast-progress"></div>
        </div>
      )}
    </div>
  );
}
