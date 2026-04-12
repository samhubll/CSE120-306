import React, { useState, useMemo } from "react";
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
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

// --- Initial Data ---
const initialLogs = [
  {
    id: 1,
    plate: "CA-7729",
    date: new Date("2026-04-08"),
    time: "10:42 AM",
    type: "Critical",
    location: "Rear Panel",
    severity: "High",
    isArchived: false,
    img: "https://images.unsplash.com/photo-1597328290883-50c5787b7c7e?auto=format&fit=crop&q=80&w=400",
    description:
      "Deep structural puncture on left rear door. Exposure to internal cargo area.",
  },
  {
    id: 2,
    plate: "TX-9910",
    date: new Date("2026-04-08"),
    time: "09:15 AM",
    type: "Moderate",
    location: "Side Skirt",
    severity: "Medium",
    isArchived: false,
    img: "https://images.unsplash.com/photo-1589133907658-0056637e6f85?auto=format&fit=crop&q=80&w=400",
    description:
      "Scraping and indentation along the passenger side lower rail.",
  },
  {
    id: 3,
    plate: "NY-4401",
    date: new Date("2026-04-07"),
    time: "04:30 PM",
    type: "Minor",
    location: "Roof",
    severity: "Low",
    isArchived: false,
    img: "https://images.unsplash.com/photo-1621905252507-b35242f8df02?auto=format&fit=crop&q=80&w=400",
    description:
      "Minor scratching detected on roof surface, likely tree branch contact.",
  },
];

const dailySummary = [
  { day: "Mon", count: 4 },
  { day: "Tue", count: 7 },
  { day: "Wed", count: 2 },
  { day: "Thu", count: 5 },
  { day: "Fri", count: 8 },
  { day: "Sat", count: 1 },
];

export default function DamageLogPage({ darkMode }) {
  const [logs, setLogs] = useState(initialLogs);
  const [expandedId, setExpandedId] = useState(null);
  const [severityFilter, setSeverityFilter] = useState("All");
  const [reportModalLog, setReportModalLog] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Date Filter States
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

  const colors = useMemo(
    () => ({
      text: darkMode ? "#f8fafc" : "#1e293b",
      subText: darkMode ? "#94a3b8" : "#64748b",
      cardBg: darkMode ? "#1e293b" : "#ffffff",
      border: darkMode ? "#334155" : "#e2e8f0",
      accent: "#6366f1",
      bg: darkMode ? "#0f172a" : "#f8fafc",
      grid: darkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)",
      input: darkMode ? "#0f172a" : "#f8fafc",
    }),
    [darkMode],
  );

  const filteredLogs = useMemo(() => {
    const priority = { Critical: 1, Moderate: 2, Minor: 3 };

    return logs
      .filter((log) => {
        // 1. Severity/Archive Filter
        const matchesSeverity =
          severityFilter === "All" || log.type === severityFilter;
        if (severityFilter === "Archived") {
          if (!log.isArchived) return false;
        } else {
          if (log.isArchived) return false;
          if (!matchesSeverity) return false;
        }

        // 2. Date Period Filter
        const logDate = new Date(log.date);
        const matchesDate =
          (!startDate || logDate >= startDate) &&
          (!endDate || logDate <= endDate);

        return matchesDate;
      })
      .sort((a, b) => priority[a.type] - priority[b.type]);
  }, [logs, severityFilter, startDate, endDate]);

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

  const handleAddSubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const newEntry = {
      id: Date.now(),
      plate: fd.get("plate"),
      date: new Date(fd.get("date")),
      time: fd.get("time"),
      type: fd.get("type"),
      location: fd.get("location"),
      description: fd.get("description"),
      isArchived: false,
      img: "https://images.unsplash.com/photo-1597328290883-50c5787b7c7e?w=400",
    };
    setLogs([newEntry, ...logs]);
    setShowAddModal(false);
  };

  const closeReport = () => setReportModalLog(null);

  return (
    <div
      style={{
        boxSizing: "border-box",
        backgroundColor: colors.bg,
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        transition: "0.3s background-color ease",
        overflow: "hidden",
      }}
    >
      {/* HEADER AREA */}
      <div style={{ padding: "20px 40px 0 40px", flexShrink: 0 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: "25px",
          }}
        >
          <div>
            <h1
              style={{
                color: colors.text,
                fontSize: "2rem",
                fontWeight: "800",
                margin: 0,
              }}
            >
              Damage Evidence Log
            </h1>
            <p style={{ color: colors.subText, margin: "5px 0 0 0" }}>
              Visual record of structural anomalies detected
            </p>
          </div>
          <button onClick={() => setShowAddModal(true)} style={actionBtn}>
            + Add Manual Record
          </button>
        </div>

        {/* ANALYTICS (From Old Code) */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: "20px",
            marginBottom: "25px",
          }}
        >
          <div
            style={{
              ...glassCard,
              backgroundColor: colors.cardBg,
              border: `1px solid ${colors.border}`,
            }}
          >
            <span
              style={{
                color: colors.subText,
                fontSize: "0.75rem",
                fontWeight: "bold",
                letterSpacing: "0.5px",
              }}
            >
              UNRESOLVED CRITICAL
            </span>
            <h2
              style={{ color: "#ef4444", fontSize: "2.5rem", margin: "10px 0" }}
            >
              12
            </h2>
            <Badge label="Daily Avg: 2.4" color="#ef4444" />
          </div>

          <div
            style={{
              ...glassCard,
              backgroundColor: colors.cardBg,
              flexGrow: 2,
              border: `1px solid ${colors.border}`,
            }}
          >
            <span
              style={{
                color: colors.subText,
                fontSize: "0.75rem",
                fontWeight: "bold",
                letterSpacing: "0.5px",
              }}
            >
              INCIDENTS PER DAY
            </span>
            <div style={{ height: "100px", marginTop: "10px" }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={dailySummary}
                  margin={{ top: 5, right: 5, left: -25, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke={colors.grid}
                  />
                  <YAxis
                    stroke={colors.subText}
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                  />
                  <XAxis
                    dataKey="day"
                    stroke={colors.subText}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: colors.grid }}
                    contentStyle={{
                      backgroundColor: colors.cardBg,
                      border: `1px solid ${colors.border}`,
                      borderRadius: "8px",
                    }}
                    labelStyle={{ color: colors.text }}
                    itemStyle={{ color: colors.text }}
                  />
                  <Bar dataKey="count" radius={2} barSize={40}>
                    {dailySummary.map((entry, index) => (
                      <Cell
                        key={index}
                        fill={entry.count > 5 ? "#ef4444" : colors.accent}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* FILTER BAR (Merged Styles) */}
        <div
          style={{
            display: "flex",
            gap: "20px",
            marginBottom: "20px",
            alignItems: "center",
            padding: "15px",
            borderRadius: "15px",
            border: `1px solid ${colors.border}`,
            backgroundColor: colors.cardBg,
          }}
        >
          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <span style={filterLabel}>Time Period:</span>

            {/* Wrapper to prevent layout shift */}
            <div style={{ width: "130px" }}>
              <DatePicker
                selected={startDate}
                onChange={(d) => setStartDate(d)}
                placeholderText="Start Date"
                className="date-input"
              />
            </div>

            <span style={{ color: colors.subText }}>to</span>

            <div style={{ width: "110px" }}>
              <DatePicker
                selected={endDate}
                onChange={(d) => setEndDate(d)}
                placeholderText="End Date"
                className="date-input"
              />
            </div>

            {(startDate || endDate) && (
              <button
                onClick={() => {
                  setStartDate(null);
                  setEndDate(null);
                }}
                style={{
                  background: "none",
                  border: "none",
                  color: "#ef4444",
                  cursor: "pointer",
                  fontSize: "0.8rem",
                }}
              >
                Reset
              </button>
            )}
          </div>

          <div
            style={{
              marginLeft: "auto",
              display: "flex",
              gap: "10px",
              alignItems: "center",
            }}
          >
            <span style={filterLabel}>Type:</span>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              style={{
                padding: "8px 12px",
                borderRadius: "8px",
                background: colors.bg,
                color: colors.text,
                border: `1px solid ${colors.border}`,
                cursor: "pointer",
              }}
            >
              <option value="All">All Active</option>
              <option value="Critical">Critical</option>
              <option value="Moderate">Moderate</option>
              <option value="Minor">Minor</option>
              <option value="Archived">Archived</option>
            </select>
          </div>
        </div>
      </div>

      {/* FEED SECTION */}
      <div style={{ flex: 1, overflowY: "auto", padding: "0 40px 40px 40px" }}>
        <div style={{ width: "100%" }}>
          {filteredLogs.length === 0 ? (
            <p
              style={{
                color: colors.subText,
                textAlign: "center",
                marginTop: "40px",
              }}
            >
              No records found for the selected filters.
            </p>
          ) : (
            filteredLogs.map((log) => (
              <div
                key={log.id}
                onClick={() => toggleExpand(log.id)}
                style={{
                  ...logCard,
                  backgroundColor: colors.cardBg,
                  border: `1px solid ${expandedId === log.id ? colors.accent : colors.border}`,
                  cursor: "pointer",
                  opacity: log.isArchived ? 0.75 : 1,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      gap: "20px",
                      alignItems: "center",
                    }}
                  >
                    <div
                      style={{
                        textAlign: "center",
                        minWidth: "80px",
                        borderRight: `1px solid ${colors.border}`,
                        paddingRight: "20px",
                      }}
                    >
                      <div
                        style={{ fontSize: "0.8rem", color: colors.subText }}
                      >
                        {new Date(log.date).toLocaleDateString()}
                      </div>
                      <div style={{ fontWeight: "bold", color: colors.text }}>
                        {log.time}
                      </div>
                    </div>
                    <div>
                      <div
                        style={{
                          fontWeight: "bold",
                          color: colors.text,
                          fontSize: "1.1rem",
                        }}
                      >
                        {log.plate}
                      </div>
                      <div
                        style={{ color: colors.subText, fontSize: "0.85rem" }}
                      >
                        {log.location}
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "15px",
                    }}
                  >
                    <span
                      style={{
                        color: log.isArchived
                          ? "#94a3b8"
                          : log.type === "Critical"
                            ? "#ef4444"
                            : log.type === "Moderate"
                              ? "#f59e0b"
                              : "#10b981",
                        fontSize: "0.75rem",
                        fontWeight: "bold",
                      }}
                    >
                      {log.isArchived ? "ARCHIVED" : log.type.toUpperCase()}
                    </span>
                    <span
                      style={{
                        color: colors.subText,
                        transform:
                          expandedId === log.id ? "rotate(180deg)" : "none",
                        transition: "0.3s",
                      }}
                    >
                      ▼
                    </span>
                  </div>
                </div>

                {expandedId === log.id && (
                  <div
                    style={{
                      marginTop: "25px",
                      display: "flex",
                      gap: "25px",
                      borderTop: `1px solid ${colors.border}`,
                      paddingTop: "20px",
                    }}
                  >
                    <img
                      src={log.img}
                      alt="Evidence"
                      style={{
                        width: "280px",
                        height: "190px",
                        borderRadius: "12px",
                        objectFit: "cover",
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <h4 style={{ color: colors.text, margin: "0 0 10px 0" }}>
                        Incident Analysis
                      </h4>
                      <p
                        style={{
                          color: colors.subText,
                          fontSize: "0.95rem",
                          lineHeight: "1.6",
                        }}
                      >
                        {log.description}
                      </p>
                      <div
                        style={{
                          marginTop: "25px",
                          display: "flex",
                          gap: "12px",
                        }}
                      >
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setReportModalLog(log);
                          }}
                          style={actionBtn}
                        >
                          Generate Report
                        </button>
                        <button
                          onClick={(e) => handleArchive(e, log.id)}
                          style={{
                            ...actionBtn,
                            backgroundColor: "transparent",
                            border: `1px solid ${log.isArchived ? "#10b981" : "#f59e0b"}`,
                            color: log.isArchived ? "#10b981" : "#f59e0b",
                          }}
                        >
                          {log.isArchived
                            ? "Unarchive Record"
                            : "Archive Record"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* REPORT MODAL (From Old Code) */}
      {reportModalLog && (
        <div style={modalOverlayStyle} onClick={closeReport}>
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              ...glassCard,
              backgroundColor: colors.cardBg,
              width: "90%",
              maxWidth: "600px",
              maxHeight: "90vh",
              overflowY: "auto",
              border: `1px solid ${colors.border}`,
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.3)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
                borderBottom: `1px solid ${colors.border}`,
                paddingBottom: "10px",
              }}
            >
              <h2 style={{ color: colors.text, margin: 0 }}>
                Incident Report Form
              </h2>
              <button
                onClick={closeReport}
                style={{
                  background: "none",
                  border: "none",
                  color: colors.subText,
                  cursor: "pointer",
                  fontSize: "1.5rem",
                }}
              >
                ×
              </button>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "15px",
                marginBottom: "15px",
              }}
            >
              <div>
                <label style={labelStyle}>Plate ID</label>
                <input
                  readOnly
                  value={reportModalLog.plate}
                  style={{
                    ...inputStyle,
                    backgroundColor: colors.input,
                    color: colors.text,
                    border: `1px solid ${colors.border}`,
                  }}
                />
              </div>
              <div>
                <label style={labelStyle}>Log Timestamp</label>
                <input
                  readOnly
                  value={`${new Date(reportModalLog.date).toLocaleDateString()} ${reportModalLog.time}`}
                  style={{
                    ...inputStyle,
                    backgroundColor: colors.input,
                    color: colors.text,
                    border: `1px solid ${colors.border}`,
                  }}
                />
              </div>
            </div>

            <div style={{ marginBottom: "15px" }}>
              <label style={labelStyle}>Detection Location</label>
              <input
                defaultValue={reportModalLog.location}
                style={{
                  ...inputStyle,
                  backgroundColor: colors.input,
                  color: colors.text,
                  border: `1px solid ${colors.border}`,
                }}
              />
            </div>

            <div style={{ marginBottom: "15px" }}>
              <label style={labelStyle}>Evidence Thumbnail</label>
              <img
                src={reportModalLog.img}
                alt="Preview"
                style={{
                  width: "100%",
                  height: "150px",
                  objectFit: "cover",
                  borderRadius: "8px",
                  border: `1px solid ${colors.border}`,
                }}
              />
            </div>

            <div style={{ marginBottom: "20px" }}>
              <label style={labelStyle}>Analysis Summary</label>
              <textarea
                rows="4"
                defaultValue={reportModalLog.description}
                style={{
                  ...inputStyle,
                  backgroundColor: colors.input,
                  color: colors.text,
                  border: `1px solid ${colors.border}`,
                  resize: "none",
                }}
              />
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button onClick={closeReport} style={{ ...actionBtn, flex: 2 }}>
                Submit Final Report
              </button>
              <button
                onClick={() => window.print()}
                style={{
                  ...actionBtn,
                  backgroundColor: "transparent",
                  border: `1px solid ${colors.border}`,
                  color: colors.text,
                  flex: 1,
                }}
              >
                Print/PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD MANUAL LOG MODAL (From New Code) */}
      {showAddModal && (
        <div style={modalOverlayStyle} onClick={() => setShowAddModal(false)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAddSubmit}
            style={{
              ...glassCard,
              backgroundColor: colors.cardBg,
              width: "450px",
              border: `1px solid ${colors.border}`,
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.3)",
            }}
          >
            <h2 style={{ color: colors.text, marginTop: 0 }}>
              Add Detection Record
            </h2>
            <input
              name="plate"
              placeholder="Plate Number"
              required
              style={formInput}
            />
            <input
              name="location"
              placeholder="Damage Location"
              required
              style={formInput}
            />
            <div style={{ display: "flex", gap: "10px" }}>
              <input name="date" type="date" required style={formInput} />
              <input name="time" type="time" required style={formInput} />
            </div>
            <select name="type" style={formInput}>
              <option>Critical</option>
              <option>Moderate</option>
              <option>Minor</option>
            </select>
            <textarea
              name="description"
              placeholder="Description..."
              rows="3"
              style={{ ...formInput, resize: "none" }}
            />
            <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
              <button type="submit" style={{ ...actionBtn, flex: 1 }}>
                Save Record
              </button>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                style={{
                  ...actionBtn,
                  background: "none",
                  border: `1px solid ${colors.border}`,
                  color: colors.text,
                  flex: 1,
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Styles for DatePicker */}
      <style>{`
        .date-input {
          padding: 8px;
          border-radius: 8px;
          border: 1px solid ${colors.border};
          background: ${colors.bg};
          color: ${colors.text};
          width: 110px;
          font-size: 0.8rem;
          outline: none;
        }
        .date-input:focus { border-color: ${colors.accent}; }
      `}</style>
    </div>
  );
}

// Reusable Components & Constants
const Badge = ({ label, color }) => (
  <span
    style={{
      padding: "4px 12px",
      borderRadius: "20px",
      fontSize: "0.7rem",
      fontWeight: "bold",
      backgroundColor: color + "22",
      color: color,
      border: `1px solid ${color}44`,
      width: "fit-content",
    }}
  >
    {label}
  </span>
);

const filterLabel = {
  fontSize: "0.7rem",
  fontWeight: "bold",
  color: "#6366f1",
  textTransform: "uppercase",
};
const labelStyle = {
  display: "block",
  fontSize: "0.7rem",
  fontWeight: "bold",
  color: "#6366f1",
  marginBottom: "5px",
  textTransform: "uppercase",
};
const inputStyle = {
  width: "100%",
  padding: "10px",
  borderRadius: "8px",
  outline: "none",
  boxSizing: "border-box",
};
const glassCard = {
  padding: "20px",
  borderRadius: "20px",
  display: "flex",
  flexDirection: "column",
  transition: "0.3s",
};
const logCard = {
  padding: "24px",
  borderRadius: "16px",
  marginBottom: "16px",
  transition: "0.3s",
};
const actionBtn = {
  padding: "10px 20px",
  borderRadius: "10px",
  border: "none",
  backgroundColor: "#6366f1",
  color: "white",
  cursor: "pointer",
  fontWeight: "bold",
  fontSize: "0.85rem",
};
const formInput = {
  width: "100%",
  padding: "12px",
  borderRadius: "8px",
  border: "1px solid #e2e8f0",
  marginBottom: "10px",
  boxSizing: "border-box",
};
const modalOverlayStyle = {
  position: "fixed",
  top: 0,
  left: 0,
  width: "100vw",
  height: "100vh",
  backgroundColor: "rgba(0,0,0,0.7)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  zIndex: 1000,
};
