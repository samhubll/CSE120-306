import React, { useState, useMemo, useEffect } from "react";
import { useLocation } from "react-router-dom";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import "./styles/ReportsPage.css";

// ---------- PDF generation (client-side via jsPDF CDN) ----------
function loadJsPDF() {
  return new Promise((resolve) => {
    if (window.jspdf) return resolve(window.jspdf.jsPDF);
    const script = document.createElement("script");
    script.src =
      "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
    script.onload = () => resolve(window.jspdf.jsPDF);
    document.head.appendChild(script);
  });
}

async function exportReportPDF(report) {
  const JsPDF = await loadJsPDF();
  const doc = new JsPDF({ unit: "pt", format: "letter" });

  const pageW = doc.internal.pageSize.getWidth();
  const margin = 48;
  let y = margin;

  // Header bar
  doc.setFillColor(99, 102, 241);
  doc.rect(0, 0, pageW, 64, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text("Trailer Damage Inspection Report", margin, 40);

  y = 90;

  // Generated timestamp
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text(`Generated: ${new Date().toLocaleString()}`, margin, y);
  y += 24;

  // Divider
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(1);
  doc.line(margin, y, pageW - margin, y);
  y += 20;

  // Section field helper
  const field = (label, value) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(label.toUpperCase(), margin, y);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text(String(value ?? "—"), margin, y + 14);
    y += 36;
  };

  // Report details
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(30, 41, 59);
  doc.text("Incident Details", margin, y);
  y += 20;

  field("Trailer Number", report.plate || report.trailer_number);
  field("Damage Location", report.location || report.damage_type);
  field(
    "Severity / Status",
    report.type || (report.damaged ? "Damaged" : "Clear")
  );
  field(
    "Date",
    report.date ||
      (report.timestamp
        ? new Date(report.timestamp).toLocaleDateString()
        : "—")
  );

  if (report.desc) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text("DESCRIPTION", margin, y);
    y += 14;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(report.desc, pageW - margin * 2);
    doc.text(lines, margin, y);
    y += lines.length * 14 + 16;
  }

  if (report.confidence !== undefined) {
    field("Confidence Score", `${(report.confidence * 100).toFixed(1)}%`);
  }
  if (report.uploaded_by) {
    field("Inspector ID", report.uploaded_by);
  }

  // Divider
  y += 4;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageW - margin, y);
  y += 20;

  // Inspection sign-off section
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(30, 41, 59);
  doc.text("Inspection Sign-Off", margin, y);
  y += 28;

  ["Inspector Name", "Signature", "Date Completed"].forEach((lbl) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(lbl, margin, y);
    doc.setDrawColor(203, 213, 225);
    doc.line(margin + 110, y + 2, pageW - margin, y + 2);
    y += 30;
  });

  // Footer
  const pageH = doc.internal.pageSize.getHeight();
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(180, 180, 180);
  doc.text("Confidential – Internal Use Only", margin, pageH - 24);
  doc.text("Page 1 of 1", pageW - margin - 40, pageH - 24);

  const filename = `report_${(
    report.plate ||
    report.trailer_number ||
    "trailer"
  )
    .replace(/\s+/g, "_")}_${Date.now()}.pdf`;
  doc.save(filename);
}
// ----------------------------------------------------------------

export default function ReportsPage({ darkMode }) {
  const location = useLocation();

  const [reports, setReports] = useState([]);
  const [severityFilter, setSeverityFilter] = useState("All Severity");
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [highlightedId, setHighlightedId] = useState(null);
  const [exportingId, setExportingId] = useState(null);
  const [notification, setNotification] = useState({
    show: false,
    message: "",
    type: "",
  });

  // ── Toast helper ──────────────────────────────────────────────
  const showToast = (message, type = "success") => {
    setNotification({ show: true, message, type });
    setTimeout(
      () => setNotification({ show: false, message: "", type: "" }),
      3000
    );
  };

  // ── Fetch reports from damage-logs endpoint ───────────────────
  useEffect(() => {
    fetch("/api/damage-logs/reported", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        if (!data.logs) return;
        const mapped = data.logs.map((incoming) => ({
          id: `log-${incoming.id}`,
          plate: incoming.trailer_number || "Unknown",
          location: incoming.damage_type || "Unknown",
          type: incoming.damaged ? "Critical" : "Minor",
          date: incoming.timestamp
            ? new Date(incoming.timestamp + "Z").toLocaleDateString()
            : new Date().toLocaleDateString(),
          img: incoming.image_filename
            ? `/api/uploads/${incoming.image_filename}`
            : "https://images.unsplash.com/photo-1597328290883-50c5787b7c7e",
          desc: `Auto-generated from damage log. Confidence: ${
            incoming.confidence != null
              ? (incoming.confidence * 100).toFixed(1) + "%"
              : "N/A"
          }. Inspector: ${incoming.uploaded_by || "N/A"}.`,
          confidence: incoming.confidence,
          uploaded_by: incoming.uploaded_by,
          damaged: incoming.damaged,
          action_taken: incoming.action_taken || null,
        }));
        setReports(mapped);
      })
      .catch((err) => console.error("Failed to load reported logs:", err));
  }, []);

  // ── Highlight newly added report from navigation state ────────
  useEffect(() => {
    const incoming = location.state?.newReport;
    if (!incoming) return;

    const mappedId = `log-${incoming.id}`;
    setHighlightedId(mappedId);
    window.scrollTo({ top: 0, behavior: "smooth" });
    const t = setTimeout(() => setHighlightedId(null), 3000);
    return () => clearTimeout(t);
  }, [location.state]);

  // ── Filtering ─────────────────────────────────────────────────
  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const isCompleted = report.action_taken === "Inspection Completed";

      const matchesSeverity =
        severityFilter === "Completed"
          ? isCompleted
          : !isCompleted &&
            (severityFilter === "All Severity" ||
              report.type === severityFilter ||
              report.severity === severityFilter);

      let matchesDate = true;
      if (startDate || endDate) {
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

  // ── Toggle complete / reopen (PATCH to backend) ───────────────
  const handleToggleComplete = async (id, currentStatus) => {
    const isCurrentlyCompleted = currentStatus === "Inspection Completed";
    const newStatus = isCurrentlyCompleted
      ? "Under Review"
      : "Inspection Completed";
    const endpoint = isCurrentlyCompleted ? "reopen" : "complete";

    try {
      const res = await fetch(`/api/reports/${id}/${endpoint}`, {
        method: "PATCH",
        credentials: "include",
      });

      if (res.ok) {
        setReports((prev) =>
          prev.map((r) =>
            r.id === id ? { ...r, action_taken: newStatus } : r
          )
        );
        showToast(
          isCurrentlyCompleted
            ? "Inspection Reopened"
            : "Inspection Completed! Congrats! 🎉",
          isCurrentlyCompleted ? "info" : "success"
        );
      }
    } catch (err) {
      console.error("Toggle complete failed:", err);
    }
  };

  // ── PDF export ────────────────────────────────────────────────
  const handleExportPDF = async (report) => {
    setExportingId(report.id);
    try {
      await exportReportPDF(report);
    } catch (err) {
      console.error("PDF export failed:", err);
      alert("Could not generate PDF. Please try again.");
    } finally {
      setExportingId(null);
    }
  };

  // ── Delete (backend + local state) ───────────────────────────
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this report?")) return;

    const numericId = id.replace("log-", "");

    try {
      const res = await fetch(`/api/damage-logs/${numericId}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (res.ok) {
        setReports((prev) => prev.filter((r) => r.id !== id));
        showToast("Report permanently deleted", "error");
      }
    } catch (err) {
      console.error("Delete failed:", err);
    }
  };

  // ── Render ────────────────────────────────────────────────────
  return (
    <div className={`reports-page${darkMode ? " dark" : ""}`}>
      {/* Header */}
      <div className="reports-header">
        <div>
          <h1 className="reports-title">Reports Archive</h1>
          <p className="reports-subtitle">
            Official documentation generated from damage logs.
          </p>
        </div>

        {/* Filter bar */}
        <div className="reports-filter-bar">
          <DatePicker
            selected={startDate}
            onChange={(d) => setStartDate(d)}
            selectsStart
            startDate={startDate}
            endDate={endDate}
            placeholderText="Start Date"
            className="reports-datepicker-input"
          />

          <span className="reports-filter-arrow">→</span>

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

          <div className="reports-filter-divider" />

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="reports-select"
          >
            <option value="All Severity">All Severity</option>
            <option value="Critical">Critical</option>
            <option value="Moderate">Moderate</option>
            <option value="Minor">Minor</option>
            <option value="Completed">Completed</option>
          </select>
        </div>
      </div>

      {/* Cards grid */}
      <div className="reports-grid">
        {filteredReports.length > 0 ? (
          filteredReports.map((report) => (
            <div
              key={report.id}
              className={`report-card${
                highlightedId === report.id ? " report-card--new" : ""
              }`}
            >
              {/* Image */}
              <div className="report-card__image-wrapper">
                <img
                  src={report.img}
                  alt="damage"
                  className="report-card__image"
                  onError={(e) => {
                    e.target.style.display = "none";
                  }}
                />
                <div
                  className={`severity-badge severity-badge--${report.type.toLowerCase()}`}
                >
                  {report.type.toUpperCase()}
                </div>
                {highlightedId === report.id && (
                  <div className="report-card__new-badge">NEW</div>
                )}
              </div>

              {/* Body */}
              <div className="report-card__body">
                <div className="report-card__meta">
                  <h3 className="report-card__plate">{report.plate}</h3>
                  <span className="report-card__date">{report.date}</span>
                </div>

                <div className="report-card__location">
                  LOCATION: {report.location.toUpperCase()}
                </div>

                <p className="report-card__desc">{report.desc}</p>

                <div className="report-card__actions">
                  {/* Toggle complete / reopen */}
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

                  {/* PDF export */}
                  <button
                    className="btn-pdf"
                    disabled={exportingId === report.id}
                    onClick={() => handleExportPDF(report)}
                  >
                    {exportingId === report.id ? "Generating…" : "Export PDF"}
                  </button>

                  {/* Delete */}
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
          <div className="reports-empty">
            <h2 className="reports-empty__title">
              {startDate || endDate || severityFilter !== "All Severity"
                ? "No matching reports"
                : "No reports yet"}
            </h2>
            <p>
              {startDate || endDate || severityFilter !== "All Severity"
                ? "Try adjusting your severity filter or date range."
                : "Go to the Damage Log, expand a record, and click Generate Report to add one here."}
            </p>
            {(startDate || endDate || severityFilter !== "All Severity") && (
              <button
                className="reports-empty__clear"
                onClick={() => {
                  setStartDate(null);
                  setEndDate(null);
                  setSeverityFilter("All Severity");
                }}
              >
                Clear all filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Toast notification */}
      {notification.show && (
        <div
          className={`toast-notification ${notification.type}${
            darkMode ? "" : " light"
          }`}
        >
          <div className="toast-content">
            <span className="toast-icon">
              {notification.type === "success" ? "✅" : "🗑️"}
            </span>
            <p>{notification.message}</p>
          </div>
          <div className="toast-progress" />
        </div>
      )}
    </div>
  );
}