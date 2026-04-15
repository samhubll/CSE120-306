import React, { useState, useMemo, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell 
} from 'recharts';
import './styles/DamageLogs.css';

export default function DamageLogPage({ darkMode }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [severityFilter, setSeverityFilter] = useState('All');
  const [reportModalLog, setReportModalLog] = useState(null);

  useEffect(() => {
    fetch('api/damage-logs', { credentials: 'include'})
      .then(r => r.json())
      .then(data => {
        if (data.logs) setLogs(data.logs);
        else setError(data.message || 'Failed to load logs');
      })
      .catch(() => setError('Could not connect to server'))
      .finally(() => setLoading(false));
  }, []);

  const colors = useMemo(() => ({
    text: darkMode ? '#f8fafc' : '#1e293b',
    subText: darkMode ? '#94a3b8' : '#64748b',
    cardBg: darkMode ? '#1e293b' : '#ffffff',
    border: darkMode ? '#334155' : '#e2e8f0',
    accent: '#6366f1',
    bg: darkMode ? '#0f172a' : '#f8fafc',
    grid: darkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
  }), [darkMode]);

  const dailySummary = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const counts = {};
    logs.forEach(log => {
      const day = days[new Date(log.timestamp + 'Z').getDay()];
      counts[day] = (counts[day] || 0) + 1;
    });
    return days.map(day => ({ day, count: counts[day] || 0}));
  }, [logs]);

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      if (severityFilter === 'Archived') return log.isArchived;
      if (log.isArchived) return false; 
      if (severityFilter === 'All') return true;
      if (severityFilter === 'Damaged') return log.damaged;
      if (severityFilter === 'No Damage') return !log.damaged;
      // return log.type === severityFilter;
      return true;
    });
  }, [logs, severityFilter]);

  const criticalCount = logs.filter(l => l.damaged && !l.isArchived).length;
  const toggleExpand = (id) => setExpandedId(expandedId === id ? null : id);

  const handleArchive = (e, id) => {
    e.stopPropagation();
    setLogs(current => current.map(log => 
      log.id === id ? { ...log, isArchived: !log.isArchived } : log
    ));
    if (expandedId === id) setExpandedId(null);
  };

  // const formatTimeStamp = (ts) => {
  //   const d = new Date(ts);
  //   return {
  //     date: d.toLocaleDateString(),
  //     time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit'}),
  //   };
  // };

  if (loading) return <div style={{ padding: 40, color: colors.text }}>Loading damage logs...</div>;
  if (error)   return <div style={{ padding: 40, color: '#ef4444' }}>{error}</div>;

  // const closeReport = () => setReportModalLog(null);

  return (
//     <div style={{ 
//       boxSizing: 'border-box', 
//       backgroundColor: colors.bg, 
//       height: '100vh', 
//       display: 'flex', 
//       flexDirection: 'column',
//       transition: '0.3s background-color ease',
//       overflow: 'hidden' // Prevents body from scrolling
//     }}>
      
//       {/* FIXED HEADER AREA */}
//       <div style={{ padding: '20px 40px 0 40px', flexShrink: 0 }}>
//         <div style={{ marginBottom: '30px' }}>
//           <h1 style={{ color: colors.text, fontSize: '2rem', fontWeight: '800', margin: 0 }}>Damage Evidence Log</h1>
//           <p style={{ color: colors.subText }}>Visual record of all structural anomalies detected</p>
//         </div>

//         {/* ANALYTICS */}
//         <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginBottom: '30px' }}>
//           <div style={{ ...glassCard, backgroundColor: colors.cardBg, border: `1px solid ${colors.border}` }}>
//              <span style={{ color: colors.subText, fontSize: '0.75rem', fontWeight: 'bold', letterSpacing: '0.5px' }}>UNRESOLVED CRITICAL</span>
//              <h2 style={{ color: '#ef4444', fontSize: '2.5rem', margin: '10px 0' }}>12</h2>
//              <Badge label="Daily Avg: 2.4" color="#ef4444" />
//           </div>

//           <div style={{ ...glassCard, backgroundColor: colors.cardBg, flexGrow: 2, border: `1px solid ${colors.border}` }}>
//             <span style={{ color: colors.subText, fontSize: '0.75rem', fontWeight: 'bold', letterSpacing: '0.5px' }}>INCIDENTS PER DAY</span>
//             <div style={{ height: '100px', marginTop: '10px' }}>
//               <ResponsiveContainer width="100%" height="100%">
//                 <BarChart data={dailySummary} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
//                   <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={colors.grid} />
//                   <YAxis stroke={colors.subText} fontSize={10} tickLine={false} axisLine={false} />
//                   <XAxis dataKey="day" stroke={colors.subText} fontSize={12} tickLine={false} axisLine={false} />
//                   <Tooltip 
//                   cursor={{ fill: colors.grid }}
//                   contentStyle={{ 
//                     backgroundColor: colors.cardBg, 
//                     border: `1px solid ${colors.border}`, 
//                     borderRadius: '8px', 
//                   }}
//                   // Add this to turn the label (Mon) and data (count: 4) white
//                   labelStyle={{ color: darkMode ? '#fff' : '#000' }} 
//                   itemStyle={{ color: darkMode ? '#fff' : '#000' }}
//                 />
//                   <Bar dataKey="count" radius={2} barSize={40}>
//                     {dailySummary.map((entry, index) => (
//                       <Cell key={index} fill={entry.count > 5 ? '#ef4444' : colors.accent} />
//                     ))}
//                   </Bar>
//                 </BarChart>
//               </ResponsiveContainer>
//             </div>
//           </div>
//         </div>

//         {/* FILTER BAR */}
//         <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px', alignItems: 'center' }}>
//           <h3 style={{ color: colors.text, margin: 0 }}>
//             {severityFilter === 'Archived' ? 'Archived Records' : 'Chronological Feed'}
//           </h3>
//           <select 
//             value={severityFilter}
//             onChange={(e) => setSeverityFilter(e.target.value)}
//             style={{ padding: '8px 12px', borderRadius: '8px', background: colors.cardBg, color: colors.text, border: `1px solid ${colors.border}`, cursor: 'pointer' }}
//           >
//             <option value="All">All Active</option>
//             <option value="Critical">Critical</option>
//             <option value="Moderate">Moderate</option>
//             <option value="Minor">Minor</option>
//             <option value="Archived">Archived</option>
//           </select>
//         </div>
//       </div>

//       {/* --- SCROLLABLE FEED SECTION --- */}
//       <div style={{ 
//         flex: 1, 
//         overflowY: 'auto', 
//         padding: '0 40px 40px 40px',
//         scrollbarWidth: 'thin' // For Firefox
//       }}>
//         <div style={{ width: '100%' }}>
//           {filteredLogs.map((log) => (
//             <div 
//               key={log.id} 
//               onClick={() => toggleExpand(log.id)}
//               style={{ 
//                 ...logCard, backgroundColor: colors.cardBg, 
//                 border: `1px solid ${expandedId === log.id ? colors.accent : colors.border}`,
//                 cursor: 'pointer',
//                 opacity: log.isArchived ? 0.75 : 1
//               }}
//             >
//               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
//                 <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
//                   <div style={{ textAlign: 'center', minWidth: '60px', borderRight: `1px solid ${colors.border}`, paddingRight: '20px' }}>
//                     {/* <div style={{ fontSize: '0.8rem', color: colors.subText }}>{log.date.split('-').slice(1).join('/')}</div>
//                     <div style={{ fontWeight: 'bold', color: colors.text }}>{log.time}</div>
//                      */}
//                      <div style={{ fontSize: '0.8rem', color: colors.subText }}>{date}</div>
//                     <div style={{ fontWeight: 'bold', color: colors.text }}>{time}</div>
//                   </div>
//                   <div>
//                     <div style={{ fontWeight: 'bold', color: colors.text, fontSize: '1.1rem' }}>{log.plate}</div>
//                     <div style={{ color: colors.subText, fontSize: '0.85rem' }}>{log.location}</div>
//                   </div>
//                 </div>
//                 <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
//                   <span style={{ 
//                     color: log.isArchived ? '#94a3b8' : (log.type === 'Critical' ? '#ef4444' : log.type === 'Moderate' ? '#f59e0b' : '#10b981'), 
//                     fontSize: '0.75rem', 
//                     fontWeight: 'bold' 
//                   }}>
//                     {log.isArchived ? 'ARCHIVED' : log.type.toUpperCase()}
//                   </span>
//                   <span style={{ color: colors.subText, transform: expandedId === log.id ? 'rotate(180deg)' : 'none', transition: '0.3s' }}>▼</span>
//                 </div>
//               </div>

//               {expandedId === log.id && (
//                 <div style={{ marginTop: '25px', display: 'flex', gap: '25px', borderTop: `1px solid ${colors.border}`, paddingTop: '20px' }}>
//                   <img src={log.img} alt="Evidence" style={{ width: '280px', height: '190px', borderRadius: '12px', objectFit: 'cover' }} />
//                   <div style={{ flex: 1 }}>
//                     <h4 style={{ color: colors.text, margin: '0 0 10px 0' }}>Incident Analysis</h4>
//                     <p style={{ color: colors.subText, fontSize: '0.95rem', lineHeight: '1.6' }}>{log.description}</p>
//                     <div style={{ marginTop: '25px', display: 'flex', gap: '12px' }}>
//                       <button onClick={(e) => {e.stopPropagation(); setReportModalLog(log)}} style={actionBtn}>Generate Report</button>
//                       <button 
//                         onClick={(e) => handleArchive(e, log.id)} 
//                         style={{ 
//                           ...actionBtn, 
//                           backgroundColor: 'transparent', 
//                           border: `1px solid ${log.isArchived ? '#10b981' : '#f59e0b'}`, 
//                           color: log.isArchived ? '#10b981' : '#f59e0b'
//                         }}
//                       >
//                         {log.isArchived ? 'Unarchive Record' : 'Archive Record'}
//                       </button>
//                     </div>
//                   </div>
//                 </div>
//               )}
//             </div>
//           ))}
//           {filteredLogs.length === 0 && (
//             <div style={{ color: colors.subText, textAlign: 'center', padding: '40px' }}>No records found.</div>
//           )}
//         </div>
//       </div>

//       {/* REPORT MODAL */}
//       {reportModalLog && (
//         <div style={modalOverlayStyle}>
//           <div style={{ ...glassCard, backgroundColor: colors.cardBg, width: '100%', maxWidth: '500px', border: `1px solid ${colors.border}` }}>
//             <h2 style={{ color: colors.text, marginTop: 0 }}>Incident Report</h2>
//             <p style={{ color: colors.subText }}>Drafting for {reportModalLog.plate}</p>
//             <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
//               <button onClick={closeReport} style={{ ...actionBtn, flex: 1 }}>Submit</button>
//               <button onClick={closeReport} style={{ ...actionBtn, backgroundColor: 'transparent', border: `1px solid ${colors.border}`, color: colors.text, flex: 1 }}>Cancel</button>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

// // Styled Helpers
// const Badge = ({ label, color }) => (
//   <span style={{ padding: '4px 12px', borderRadius: '20px', fontSize: '0.7rem', fontWeight: 'bold', backgroundColor: color + '22', color: color, border: `1px solid ${color}44`, width: 'fit-content' }}>
//     {label}
//   </span>

    <div className={`damage-page-container ${darkMode ? 'dark' : ''}`}>
      
      <div className="header-area">
        <div className="title-section">
          <h1>Damage Evidence Log</h1>
          <p className="subtext">Visual record of all structural anomalies detected</p>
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
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={colors.grid} />
                  <XAxis dataKey="day" stroke={colors.text} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke={colors.text} fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]} fill={colors.accent} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="filter-bar">
          <h3>{severityFilter === 'Archived' ? 'Archived Records' : 'Chronological Feed'}</h3>
          <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
            <option value="All">All</option>
            <option value="Damaged">Damaged</option>
            <option value="No Damage">No Damage</option>
            <option value="Archived">Archived</option>
          </select>
        </div>
      </div>

      <div className="scrollable-feed">
        {filteredLogs.map(log => (
          <div 
            key={log.id} 
            className={`log-card ${expandedId === log.id ? 'expanded' : ''} ${log.isArchived ? 'archived' : ''}`}
            onClick={() => toggleExpand(log.id)}
          >
            <div className="log-row-main">
              <div className="log-time-block">
                <div className="date">{new Date(log.timestamp).toLocaleDateString()}</div>
                <div className="time">{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
              </div>
              <div className="log-info-block">
                <div className="trailer-num">{log.trailer_number || 'Unknown'}</div>
                <div className="damage-type">{log.damage_type || 'No Type'}</div>
              </div>
              <div className="log-status-block">
                <span className={`status-tag ${log.damaged ? 'is-damaged' : 'is-clear'}`}>
                  {log.damaged ? 'DAMAGED' : 'CLEAR'}
                </span>
              </div>
            </div>

            {expandedId === log.id && (
              <div className="log-details-expanded">
                {log.image_filename && (
                  <img src={`/api/uploads/${log.image_filename}`} alt="Evidence" className="evidence-img" />
                )}
                <div className="details-text">
                  <h4>Analysis Summary</h4>
                  <p>Confidence Score: {(log.confidence * 100).toFixed(1)}%</p>
                  <p>Inspector ID: {log.uploaded_by}</p>
                  <div className="btn-group">
                    <button className="action-btn" onClick={(e) => { e.stopPropagation(); setReportModalLog(log); }}>Report</button>
                    <button className="action-btn outline" onClick={(e) => handleArchive(e, log.id)}>
                      {log.isArchived ? 'Unarchive' : 'Archive'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// const glassCard = { padding: '20px', borderRadius: '20px', display: 'flex', flexDirection: 'column', transition: '0.3s' };
// const logCard = { padding: '24px', borderRadius: '16px', marginBottom: '16px', transition: '0.3s' };
// const actionBtn = { padding: '10px 20px', borderRadius: '10px', border: 'none', backgroundColor: '#6366f1', color: 'white', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem' };
// const modalOverlayStyle = { position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 };