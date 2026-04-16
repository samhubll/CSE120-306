import React, { useState, useMemo, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell 
} from 'recharts';
import './styles/DamageLogs.css';
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

export default function DamageLogPage({ darkMode }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [severityFilter, setSeverityFilter] = useState("All");
  const [reportModalLog, setReportModalLog] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Date Filter States
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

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
    
      
//       const priority = { Critical: 1, Moderate: 2, Minor: 3 };

  //     return logs
  //       .filter((log) => {
  //         // 1. Severity/Archive Filter
  //         const matchesSeverity =
  //           severityFilter === "All" || log.type === severityFilter;
  //         if (severityFilter === "Archived") {
  //           if (!log.isArchived) return false;
  //         } else {
  //           if (log.isArchived) return false;
  //           if (!matchesSeverity) return false;
  //         }

  //         // 2. Date Period Filter
  //         const logDate = new Date(log.date);
  //         const matchesDate =
  //           (!startDate || logDate >= startDate) &&
  //           (!endDate || logDate <= endDate);

  //         return matchesDate;
  //       })
  //       .sort((a, b) => priority[a.type] - priority[b.type]);
  //   }, [logs, severityFilter, startDate, endDate]);
    });
  }, [logs, severityFilter]);

  const criticalCount = logs.filter(l => l.damaged && !l.isArchived).length;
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

        <div className="filter-header">
          <h3>{severityFilter === 'Archived' ? 'Archived Records' : 'Chronological Feed'}</h3>
          <select className= "filter-bar" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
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
                <div className="time">
                  {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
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
                <div className="details-text">
                  <h4>Incident Analysis</h4>
                  
                  <div className="details-text-info">
                    <p>Confidence Score: {(log.confidence * 100).toFixed(1)}%</p>
                    <p>Inspector ID: {log.uploaded_by}</p>
                    {log.image_filename && (
                      <img src={`/api/uploads/${log.image_filename}`} alt="Evidence" className="evidence-img" />
                    )}
                  </div>

                  <div className="btn-group">
                    <button className="action-btn" onClick={(e) => { e.stopPropagation(); setReportModalLog(log); }}>Generate Report</button>
                    <button className={`action-btn-outline ${log.isArchived ? 'unarchived' : 'archived'}`} onClick={(e) => handleArchive(e, log.id)}>
                      {log.isArchived ? 'Unarchive' : 'Archive'} Record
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
