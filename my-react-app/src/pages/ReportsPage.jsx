<<<<<<< HEAD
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
=======
import React, { useState, useMemo, useEffect } from "react";
import { useLocation } from "react-router-dom";
>>>>>>> 9f456a9 (Working Reports Page and updated styling)
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import "./styles/ReportsPage.css";

// ---------- PDF generation (client-side via jsPDF CDN) ----------
// jsPDF is loaded dynamically so no bundler config is needed.
// If you already have jsPDF in your package.json you can import it directly instead.
function loadJsPDF() {
  return new Promise((resolve) => {
    if (window.jspdf) return resolve(window.jspdf.jsPDF);
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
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

  // ── Header bar ──────────────────────────────────────────────
  doc.setFillColor(99, 102, 241); // indigo-500
  doc.rect(0, 0, pageW, 64, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text("Trailer Damage Inspection Report", margin, 40);

  y = 90;

  // ── Generated timestamp ──────────────────────────────────────
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text(`Generated: ${new Date().toLocaleString()}`, margin, y);
  y += 24;

  // ── Divider ──────────────────────────────────────────────────
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(1);
  doc.line(margin, y, pageW - margin, y);
  y += 20;

  // ── Section helper ───────────────────────────────────────────
  const field = (label, value) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text(label.toUpperCase(), margin, y);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59); // slate-800
    doc.text(String(value ?? "—"), margin, y + 14);
    y += 36;
  };

  // ── Report details ───────────────────────────────────────────
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(30, 41, 59);
  doc.text("Incident Details", margin, y);
  y += 20;

  field("Trailer Number", report.plate || report.trailer_number);
  field("Damage Location", report.location || report.damage_type);
  field("Severity / Status", report.type || (report.damaged ? "Damaged" : "Clear"));
  field("Date", report.date || (report.timestamp ? new Date(report.timestamp).toLocaleDateString() : "—"));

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

  // ── Divider ──────────────────────────────────────────────────
  y += 4;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageW - margin, y);
  y += 20;

  // ── Inspection sign-off section ──────────────────────────────
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(30, 41, 59);
  doc.text("Inspection Sign-Off", margin, y);
  y += 28;

  const signatureFields = ["Inspector Name", "Signature", "Date Completed"];
  signatureFields.forEach((lbl) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(lbl, margin, y);
    doc.setDrawColor(203, 213, 225);
    doc.line(margin + 110, y + 2, pageW - margin, y + 2);
    y += 30;
  });

  // ── Footer ───────────────────────────────────────────────────
  const pageH = doc.internal.pageSize.getHeight();
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(180, 180, 180);
  doc.text("Confidential – Internal Use Only", margin, pageH - 24);
  doc.text(`Page 1 of 1`, pageW - margin - 40, pageH - 24);

  // ── Save ─────────────────────────────────────────────────────
  const filename = `report_${(report.plate || report.trailer_number || "trailer").replace(/\s+/g, "_")}_${Date.now()}.pdf`;
  doc.save(filename);
}
// ----------------------------------------------------------------

let _nextId = 1;

export default function ReportsPage() {
  const location = useLocation();

  const [reports, setReports] = useState([]);
  const [severityFilter, setSeverityFilter] = useState("All Severity");
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
<<<<<<< HEAD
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
=======
  const [highlightedId, setHighlightedId] = useState(null);
  const [exportingId, setExportingId] = useState(null);

  useEffect(() => {
    fetch('/api/damage-logs/reported', { credentials: 'include' })
      .then(r => r.json())
      .then(data => {
        if (!data.logs) return;
        const mapped = data.logs.map(incoming => ({
          id: `log-${incoming.id}`,
          plate: incoming.trailer_number || 'Unknown',
          location: incoming.damage_type || 'Unknown',
          type: incoming.damaged ? 'Critical' : 'Minor',
          date: incoming.timestamp
            ? new Date(incoming.timestamp).toLocaleDateString()
            : new Date().toLocaleDateString(),
          img: incoming.image_filename
            ? `/api/uploads/${incoming.image_filename}`
            : 'https://images.unsplash.com/photo-1597328290883-50c5787b7c7e',
          desc: `Auto-generated from damage log. Confidence: ${
            incoming.confidence != null
              ? (incoming.confidence * 100).toFixed(1) + '%'
              : 'N/A'
          }. Inspector: ${incoming.uploaded_by || 'N/A'}.`,
          confidence: incoming.confidence,
          uploaded_by: incoming.uploaded_by,
          damaged: incoming.damaged,
        }));
        setReports(mapped);
      })
      .catch(err => console.error('Failed to load reported logs:', err));
  }, []);

  // ── Highlight newly added report from navigation state ──
  useEffect(() => {
    const incoming = location.state?.newReport;
    if (!incoming) return;

    const mappedId = `log-${incoming.id}`;
    setHighlightedId(mappedId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const t = setTimeout(() => setHighlightedId(null), 3000);
    return () => clearTimeout(t);
  }, [location.state]);


  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const reportDate = new Date(report.date);
>>>>>>> 9f456a9 (Working Reports Page and updated styling)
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
        const d = new Date(new Date(reportDate).setHours(0, 0, 0, 0));
        const s = new Date(new Date(startDate).setHours(0, 0, 0, 0));
        const e = new Date(new Date(endDate).setHours(0, 0, 0, 0));
        matchesDate = d >= s && d <= e;
      } else if (startDate) {
        const d = new Date(new Date(reportDate).setHours(0, 0, 0, 0));
        const s = new Date(new Date(startDate).setHours(0, 0, 0, 0));
        matchesDate = d >= s;
>>>>>>> 4b30902 (cleanups for frontend)
      }

      return matchesSeverity && matchesDate;
    });
  }, [reports, severityFilter, startDate, endDate]);

<<<<<<< HEAD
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
=======
  const handleDelete = (id) => {
    setReports((prev) => prev.filter((r) => r.id !== id));
  };

  const handleCompleteInspection = async (report) => {
    setExportingId(report.id);
    try {
      await exportReportPDF(report);
    } catch (err) {
      console.error("PDF export failed:", err);
      alert("Could not generate PDF. Please try again.");
    } finally {
      setExportingId(null);
>>>>>>> 9f456a9 (Working Reports Page and updated styling)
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
<<<<<<< HEAD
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

=======
            <div
              key={report.id}
              className={`report-card ${highlightedId === report.id ? "report-card--new" : ""}`}
            >
>>>>>>> 9f456a9 (Working Reports Page and updated styling)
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
                <div className={`severity-badge severity-badge--${report.type.toLowerCase()}`}>
>>>>>>> 4b30902 (cleanups for frontend)
                  {report.type.toUpperCase()}
                </div>
                {highlightedId === report.id && (
                  <div className="report-card__new-badge">NEW</div>
                )}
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
<<<<<<< HEAD
                  <button className="btn-inspection">Complete Inspection</button>
                  <button className="btn-delete">Delete</button>
>>>>>>> 4b30902 (cleanups for frontend)
=======
                  <button
                    className="btn-inspection"
                    disabled={exportingId === report.id}
                    onClick={() => handleCompleteInspection(report)}
                  >
                    {exportingId === report.id ? "Generating…" : "Complete Inspection"}
                  </button>
                  <button className="btn-delete" onClick={() => handleDelete(report.id)}>
                    Delete
                  </button>
>>>>>>> 9f456a9 (Working Reports Page and updated styling)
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
<<<<<<< HEAD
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
=======
            <h2 className="reports-empty__title">No reports yet</h2>
            <p>Go to the Damage Log, expand a record, and click <strong>Generate Report</strong> to add one here.</p>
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
>>>>>>> 9f456a9 (Working Reports Page and updated styling)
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