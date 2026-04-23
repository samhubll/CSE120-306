import React, { useState, useMemo } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

export default function ReportsPage({ darkMode }) {
  const [severityFilter, setSeverityFilter] = useState("All Severity");
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

  // Syncing with your Settings.jsx palette
  const colors = {
    pageBg: darkMode ? "#0f172a" : "#f8fafc",
    cardBg: darkMode ? "#1e293b" : "#ffffff",
    text: darkMode ? "#f8fafc" : "#1e293b",
    subText: darkMode ? "#94a3b8" : "#64748b",
    grid: darkMode ? "#334155" : "#e2e8f0",
    accent: "#6366f1", // Indigo
    danger: "#ef4444", // Red for delete
    critical: "#ef4444",
    moderate: "#f59e0b",
    minor: "#10b981",
  };

  const reports = [
    {
      id: 1,
      plate: "CA-7729",
      location: "Rear Panel",
      type: "Critical",
      date: "4/7/2026",
      img: "https://images.unsplash.com/photo-1597328290883-50c5787b7c7e",
      desc: "Deep structural puncture on left rear door. Exposure to internal cargo area.",
    },
    {
      id: 2,
      plate: "TX-9910",
      location: "Side Skirt",
      type: "Moderate",
      date: "4/12/2026",
      img: "https://images.unsplash.com/photo-1591511210926-7f4158145450",
      desc: "Scraping and indentation along the passenger side lower rail.",
    },
    {
      id: 3,
      plate: "NY-4401",
      location: "Roof",
      type: "Minor",
      date: "4/20/2026",
      img: "https://images.unsplash.com/photo-1593122285514-61c0f1606d5c",
      desc: "Minor scratching detected on roof surface.",
    },
  ];

  // The logic that makes the filters actually work
  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const reportDate = new Date(report.date);

      // 1. Severity Filter logic
      const matchesSeverity =
        severityFilter === "All Severity" || report.type === severityFilter;

      // 2. Date Range Filter logic
      let matchesDate = true;
      if (startDate && endDate) {
        // Clear time components for accurate day-to-day comparison
        const d = new Date(reportDate.setHours(0, 0, 0, 0));
        const s = new Date(startDate.setHours(0, 0, 0, 0));
        const e = new Date(endDate.setHours(0, 0, 0, 0));
        matchesDate = d >= s && d <= e;
      } else if (startDate) {
        const d = new Date(reportDate.setHours(0, 0, 0, 0));
        const s = new Date(startDate.setHours(0, 0, 0, 0));
        matchesDate = d >= s;
      }

      return matchesSeverity && matchesDate;
    });
  }, [severityFilter, startDate, endDate]);

  return (
    <div
      style={{
        padding: "40px",
        backgroundColor: colors.pageBg,
        minHeight: "100vh",
        color: colors.text,
        transition: "background-color 0.3s ease",
        boxSizing: "border-box",
      }}
    >
      <style>{`
        .filter-bar {
          display: flex;
          gap: 15px;
          align-items: center;
          background-color: ${colors.cardBg};
          padding: 10px 20px;
          border-radius: 15px;
          border: 1px solid ${colors.grid};
        }
        .reports-datepicker-input {
          background: transparent;
          border: none;
          color: ${colors.text};
          width: 110px;
          outline: none;
          cursor: pointer;
          font-size: 0.85rem;
        }
        .custom-select {
          background: transparent;
          border: none;
          color: ${colors.text};
          outline: none;
          cursor: pointer;
          font-weight: 600;
        }
        .custom-select option {
          background-color: ${colors.cardBg};
          color: ${colors.text};
        }
        .report-card {
          background-color: ${colors.cardBg};
          border: 1px solid ${colors.grid};
          border-radius: 24px;
          overflow: hidden;
          transition: transform 0.2s;
          display: flex;
          flex-direction: column;
        }
        .report-card:hover {
          transform: translateY(-5px);
          border-color: ${colors.accent};
        }
        .btn-inspection {
          flex: 2;
          padding: 12px;
          background-color: ${colors.accent};
          border: none;
          color: white;
          border-radius: 12px;
          font-weight: 700;
          cursor: pointer;
        }
        .btn-delete {
          flex: 1;
          padding: 12px;
          background-color: transparent;
          border: 1px solid ${colors.grid};
          color: ${colors.subText};
          border-radius: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }
        .btn-delete:hover {
          background-color: ${colors.danger};
          color: white;
          border-color: ${colors.danger};
        }
        .severity-badge {
          position: absolute;
          top: 15px;
          right: 15px;
          background-color: rgba(15, 23, 42, 0.8);
          backdrop-filter: blur(4px);
          padding: 5px 12px;
          border-radius: 20px;
          font-size: 0.7rem;
          font-weight: 900;
          border: 1px solid currentColor;
        }
      `}</style>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "40px",
        }}
      >
        <div>
          <h1 style={{ fontSize: "2.5rem", fontWeight: "700", margin: 0 }}>
            Reports Archive
          </h1>
          <p style={{ color: colors.subText, margin: "5px 0 0 0" }}>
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
          <span style={{ color: colors.subText }}>→</span>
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
          <div
            style={{
              width: "1px",
              height: "20px",
              backgroundColor: colors.grid,
              margin: "0 10px",
            }}
          />

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="custom-select"
          >
            <option value="All Severity">All Severity</option>
            <option value="Critical">Critical</option>
            <option value="Moderate">Moderate</option>
            <option value="Minor">Minor</option>
          </select>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
          gap: "30px",
        }}
      >
        {filteredReports.length > 0 ? (
          filteredReports.map((report) => (
            <div key={report.id} className="report-card">
              <div style={{ position: "relative", height: "200px" }}>
                <img
                  src={report.img}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  alt="damage"
                />
                <div
                  className="severity-badge"
                  style={{ color: colors[report.type.toLowerCase()] }}
                >
                  {report.type.toUpperCase()}
                </div>
              </div>

              <div
                style={{
                  padding: "25px",
                  display: "flex",
                  flexDirection: "column",
                  flexGrow: 1,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: "10px",
                  }}
                >
                  <h3
                    style={{ margin: 0, fontSize: "1.4rem", fontWeight: 700 }}
                  >
                    {report.plate}
                  </h3>
                  <span style={{ color: colors.subText, fontSize: "0.8rem" }}>
                    {report.date}
                  </span>
                </div>

                <div
                  style={{
                    fontSize: "0.75rem",
                    color: colors.accent,
                    marginBottom: "12px",
                    fontWeight: "800",
                    letterSpacing: "0.5px",
                  }}
                >
                  LOCATION: {report.location.toUpperCase()}
                </div>

                <p
                  style={{
                    color: colors.subText,
                    fontSize: "0.9rem",
                    lineHeight: "1.6",
                    margin: "0 0 25px 0",
                    flexGrow: 1,
                  }}
                >
                  {report.desc}
                </p>

                <div style={{ display: "flex", gap: "12px" }}>
                  <button className="btn-inspection">
                    Complete Inspection
                  </button>
                  <button className="btn-delete">Delete</button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div
            style={{
              gridColumn: "1 / -1",
              textAlign: "center",
              padding: "80px 0",
              color: colors.subText,
              border: `2px dashed ${colors.grid}`,
              borderRadius: "24px",
            }}
          >
            <h2 style={{ marginBottom: "10px" }}>No matching reports</h2>
            <p>Try adjusting your severity filter or date range.</p>
            <button
              onClick={() => {
                setStartDate(null);
                setEndDate(null);
                setSeverityFilter("All Severity");
              }}
              style={{
                background: "none",
                border: "none",
                color: colors.accent,
                cursor: "pointer",
                fontWeight: 700,
                marginTop: "10px",
              }}
            >
              Clear all filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
