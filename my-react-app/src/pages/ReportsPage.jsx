<<<<<<< HEAD
import React, { useState, useMemo, useEffect } from "react";
=======
// import React, { useState, useMemo } from "react";
// import DatePicker from "react-datepicker";
// import "react-datepicker/dist/react-datepicker.css";

// export default function ReportsPage({ darkMode }) {
//   const [severityFilter, setSeverityFilter] = useState("All Severity");
//   const [startDate, setStartDate] = useState(null);
//   const [endDate, setEndDate] = useState(null);

//   // Syncing with your Settings.jsx palette
//   const colors = {
//     pageBg: darkMode ? "#0f172a" : "#f8fafc",
//     cardBg: darkMode ? "#1e293b" : "#ffffff",
//     text: darkMode ? "#f8fafc" : "#1e293b",
//     subText: darkMode ? "#94a3b8" : "#64748b",
//     grid: darkMode ? "#334155" : "#e2e8f0",
//     accent: "#6366f1", // Indigo
//     danger: "#ef4444", // Red for delete
//     critical: "#ef4444",
//     moderate: "#f59e0b",
//     minor: "#10b981",
//   };

//   const reports = [
//     {
//       id: 1,
//       plate: "CA-7729",
//       location: "Rear Panel",
//       type: "Critical",
//       date: "4/7/2026",
//       img: "https://images.unsplash.com/photo-1597328290883-50c5787b7c7e",
//       desc: "Deep structural puncture on left rear door. Exposure to internal cargo area.",
//     },
//     {
//       id: 2,
//       plate: "TX-9910",
//       location: "Side Skirt",
//       type: "Moderate",
//       date: "4/12/2026",
//       img: "https://images.unsplash.com/photo-1591511210926-7f4158145450",
//       desc: "Scraping and indentation along the passenger side lower rail.",
//     },
//     {
//       id: 3,
//       plate: "NY-4401",
//       location: "Roof",
//       type: "Minor",
//       date: "4/20/2026",
//       img: "https://images.unsplash.com/photo-1593122285514-61c0f1606d5c",
//       desc: "Minor scratching detected on roof surface.",
//     },
//   ];

//   // The logic that makes the filters actually work
//   const filteredReports = useMemo(() => {
//     return reports.filter((report) => {
//       const reportDate = new Date(report.date);

//       // 1. Severity Filter logic
//       const matchesSeverity =
//         severityFilter === "All Severity" || report.type === severityFilter;

//       // 2. Date Range Filter logic
//       let matchesDate = true;
//       if (startDate && endDate) {
//         // Clear time components for accurate day-to-day comparison
//         const d = new Date(reportDate.setHours(0, 0, 0, 0));
//         const s = new Date(startDate.setHours(0, 0, 0, 0));
//         const e = new Date(endDate.setHours(0, 0, 0, 0));
//         matchesDate = d >= s && d <= e;
//       } else if (startDate) {
//         const d = new Date(reportDate.setHours(0, 0, 0, 0));
//         const s = new Date(startDate.setHours(0, 0, 0, 0));
//         matchesDate = d >= s;
//       }

//       return matchesSeverity && matchesDate;
//     });
//   }, [severityFilter, startDate, endDate]);

//   return (
//     <div
//       style={{
//         padding: "40px",
//         backgroundColor: colors.pageBg,
//         minHeight: "100vh",
//         color: colors.text,
//         transition: "background-color 0.3s ease",
//         boxSizing: "border-box",
//       }}
//     >
//       <style>{`
//         .filter-bar {
//           display: flex;
//           gap: 15px;
//           align-items: center;
//           background-color: ${colors.cardBg};
//           padding: 10px 20px;
//           border-radius: 15px;
//           border: 1px solid ${colors.grid};
//         }
//         .reports-datepicker-input {
//           background: transparent;
//           border: none;
//           color: ${colors.text};
//           width: 110px;
//           outline: none;
//           cursor: pointer;
//           font-size: 0.85rem;
//         }
//         .custom-select {
//           background: transparent;
//           border: none;
//           color: ${colors.text};
//           outline: none;
//           cursor: pointer;
//           font-weight: 600;
//         }
//         .custom-select option {
//           background-color: ${colors.cardBg};
//           color: ${colors.text};
//         }
//         .report-card {
//           background-color: ${colors.cardBg};
//           border: 1px solid ${colors.grid};
//           border-radius: 24px;
//           overflow: hidden;
//           transition: transform 0.2s;
//           display: flex;
//           flex-direction: column;
//         }
//         .report-card:hover {
//           transform: translateY(-5px);
//           border-color: ${colors.accent};
//         }
//         .btn-inspection {
//           flex: 2;
//           padding: 12px;
//           background-color: ${colors.accent};
//           border: none;
//           color: white;
//           border-radius: 12px;
//           font-weight: 700;
//           cursor: pointer;
//         }
//         .btn-delete {
//           flex: 1;
//           padding: 12px;
//           background-color: transparent;
//           border: 1px solid ${colors.grid};
//           color: ${colors.subText};
//           border-radius: 12px;
//           font-weight: 600;
//           cursor: pointer;
//           transition: all 0.2s;
//         }
//         .btn-delete:hover {
//           background-color: ${colors.danger};
//           color: white;
//           border-color: ${colors.danger};
//         }
//         .severity-badge {
//           position: absolute;
//           top: 15px;
//           right: 15px;
//           background-color: rgba(15, 23, 42, 0.8);
//           backdrop-filter: blur(4px);
//           padding: 5px 12px;
//           border-radius: 20px;
//           font-size: 0.7rem;
//           font-weight: 900;
//           border: 1px solid currentColor;
//         }
//       `}</style>

//       <div
//         style={{
//           display: "flex",
//           justifyContent: "space-between",
//           alignItems: "center",
//           marginBottom: "40px",
//         }}
//       >
//         <div>
//           <h1 style={{ fontSize: "2.5rem", fontWeight: "700", margin: 0 }}>
//             Reports Archive
//           </h1>
//           <p style={{ color: colors.subText, margin: "5px 0 0 0" }}>
//             Official documentation generated from damage logs.
//           </p>
//         </div>

//         <div className="filter-bar">
//           <DatePicker
//             selected={startDate}
//             onChange={(d) => setStartDate(d)}
//             selectsStart
//             startDate={startDate}
//             endDate={endDate}
//             placeholderText="Start Date"
//             className="reports-datepicker-input"
//           />
//           <span style={{ color: colors.subText }}>→</span>
//           <DatePicker
//             selected={endDate}
//             onChange={(d) => setEndDate(d)}
//             selectsEnd
//             startDate={startDate}
//             endDate={endDate}
//             minDate={startDate}
//             placeholderText="End Date"
//             className="reports-datepicker-input"
//           />
//           <div
//             style={{
//               width: "1px",
//               height: "20px",
//               backgroundColor: colors.grid,
//               margin: "0 10px",
//             }}
//           />

//           <select
//             value={severityFilter}
//             onChange={(e) => setSeverityFilter(e.target.value)}
//             className="custom-select"
//           >
//             <option value="All Severity">All Severity</option>
//             <option value="Critical">Critical</option>
//             <option value="Moderate">Moderate</option>
//             <option value="Minor">Minor</option>
//           </select>
//         </div>
//       </div>

//       <div
//         style={{
//           display: "grid",
//           gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
//           gap: "30px",
//         }}
//       >
//         {filteredReports.length > 0 ? (
//           filteredReports.map((report) => (
//             <div key={report.id} className="report-card">
//               <div style={{ position: "relative", height: "200px" }}>
//                 <img
//                   src={report.img}
//                   style={{ width: "100%", height: "100%", objectFit: "cover" }}
//                   alt="damage"
//                 />
//                 <div
//                   className="severity-badge"
//                   style={{ color: colors[report.type.toLowerCase()] }}
//                 >
//                   {report.type.toUpperCase()}
//                 </div>
//               </div>

//               <div
//                 style={{
//                   padding: "25px",
//                   display: "flex",
//                   flexDirection: "column",
//                   flexGrow: 1,
//                 }}
//               >
//                 <div
//                   style={{
//                     display: "flex",
//                     justifyContent: "space-between",
//                     marginBottom: "10px",
//                   }}
//                 >
//                   <h3
//                     style={{ margin: 0, fontSize: "1.4rem", fontWeight: 700 }}
//                   >
//                     {report.plate}
//                   </h3>
//                   <span style={{ color: colors.subText, fontSize: "0.8rem" }}>
//                     {report.date}
//                   </span>
//                 </div>

//                 <div
//                   style={{
//                     fontSize: "0.75rem",
//                     color: colors.accent,
//                     marginBottom: "12px",
//                     fontWeight: "800",
//                     letterSpacing: "0.5px",
//                   }}
//                 >
//                   LOCATION: {report.location.toUpperCase()}
//                 </div>

//                 <p
//                   style={{
//                     color: colors.subText,
//                     fontSize: "0.9rem",
//                     lineHeight: "1.6",
//                     margin: "0 0 25px 0",
//                     flexGrow: 1,
//                   }}
//                 >
//                   {report.desc}
//                 </p>

//                 <div style={{ display: "flex", gap: "12px" }}>
//                   <button className="btn-inspection">
//                     Complete Inspection
//                   </button>
//                   <button className="btn-delete">Delete</button>
//                 </div>
//               </div>
//             </div>
//           ))
//         ) : (
//           <div
//             style={{
//               gridColumn: "1 / -1",
//               textAlign: "center",
//               padding: "80px 0",
//               color: colors.subText,
//               border: `2px dashed ${colors.grid}`,
//               borderRadius: "24px",
//             }}
//           >
//             <h2 style={{ marginBottom: "10px" }}>No matching reports</h2>
//             <p>Try adjusting your severity filter or date range.</p>
//             <button
//               onClick={() => {
//                 setStartDate(null);
//                 setEndDate(null);
//                 setSeverityFilter("All Severity");
//               }}
//               style={{
//                 background: "none",
//                 border: "none",
//                 color: colors.accent,
//                 cursor: "pointer",
//                 fontWeight: 700,
//                 marginTop: "10px",
//               }}
//             >
//               Clear all filters
//             </button>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }
import React, { useState, useMemo } from "react";
>>>>>>> 4b30902 (cleanups for frontend)
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import "./styles/ReportsPage.css";

export default function ReportsPage() {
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

<<<<<<< HEAD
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
=======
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
>>>>>>> 4b30902 (cleanups for frontend)

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const isCompleted = report.action_taken === "Inspection Completed";

<<<<<<< HEAD
      // 1. Severity/Status Filter
      // Note: Mapping severityFilter to report.type if that's what your DB uses
=======
>>>>>>> 4b30902 (cleanups for frontend)
      const matchesSeverity =
        severityFilter === "Completed"
          ? isCompleted
          : !isCompleted &&
            (severityFilter === "All Severity" ||
              report.type === severityFilter || // Changed from report.severity
              report.severity === severityFilter);

<<<<<<< HEAD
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
=======
      let matchesDate = true;
      if (startDate && endDate) {
        const d = new Date(reportDate.setHours(0, 0, 0, 0));
        const s = new Date(startDate.setHours(0, 0, 0, 0));
        const e = new Date(endDate.setHours(0, 0, 0, 0));
        matchesDate = d >= s && d <= e;
      } else if (startDate) {
        const d = new Date(reportDate.setHours(0, 0, 0, 0));
        const s = new Date(startDate.setHours(0, 0, 0, 0));
        matchesDate = d >= s;
>>>>>>> 4b30902 (cleanups for frontend)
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
<<<<<<< HEAD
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
=======
    <div className="reports-page">

      {/* HEADER */}
>>>>>>> 4b30902 (cleanups for frontend)
      <div className="reports-header">
        <div>
          <h1 className="reports-title">Reports Archive</h1>
          <p className="reports-subtitle">
            Official documentation generated from damage logs.
          </p>
        </div>

        {/* FILTER BAR */}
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
<<<<<<< HEAD

          <span className="reports-subtitle">→</span>

=======
          <span className="reports-filter-arrow">→</span>
>>>>>>> 4b30902 (cleanups for frontend)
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
<<<<<<< HEAD

          <div className="divider" />

=======
          <div className="reports-filter-divider" />
>>>>>>> 4b30902 (cleanups for frontend)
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

<<<<<<< HEAD
      {/* Grid */}
=======
      {/* CARDS GRID */}
>>>>>>> 4b30902 (cleanups for frontend)
      <div className="reports-grid">
        {filteredReports.length > 0 ? (
          filteredReports.map((report) => (
            <div key={report.id} className="report-card">
<<<<<<< HEAD
              {/* Image */}
              <div className="report-image-wrapper">
                <img src={report.img} alt="damage" className="report-image" />

                <div
                  className="severity-badge"
                  style={{
                    color: colors[report.type.toLowerCase()],
                  }}
                >
=======

              {/* Image */}
              <div className="report-card__image-wrapper">
                <img
                  src={report.img}
                  alt="damage"
                  className="report-card__image"
                />
                <div className={`severity-badge severity-badge--${report.type.toLowerCase()}`}>
>>>>>>> 4b30902 (cleanups for frontend)
                  {report.type.toUpperCase()}
                </div>
              </div>

<<<<<<< HEAD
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
=======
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
                  <button className="btn-inspection">Complete Inspection</button>
                  <button className="btn-delete">Delete</button>
>>>>>>> 4b30902 (cleanups for frontend)
                </div>
              </div>
            </div>
          ))
        ) : (
<<<<<<< HEAD
          <div className="empty-state">
            <h2>No matching reports</h2>
=======
          <div className="reports-empty">
            <h2 className="reports-empty__title">No matching reports</h2>
>>>>>>> 4b30902 (cleanups for frontend)
            <p>Try adjusting your severity filter or date range.</p>

            <button
<<<<<<< HEAD
              className="clear-btn"
=======
              className="reports-empty__clear"
>>>>>>> 4b30902 (cleanups for frontend)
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