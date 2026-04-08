import React, { useState, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell 
} from 'recharts';

// --- Mock Data ---
const initialLogs = [
  { 
    id: 1, plate: 'CA-7729', date: '2026-04-08', time: '10:42 AM', type: 'Critical', 
    location: 'Rear Panel', severity: 'High',
    img: 'https://images.unsplash.com/photo-1597328290883-50c5787b7c7e?auto=format&fit=crop&q=80&w=400',
    description: 'Deep structural puncture on left rear door. Exposure to internal cargo area.'
  },
  { 
    id: 2, plate: 'TX-9910', date: '2026-04-08', time: '09:15 AM', type: 'Moderate', 
    location: 'Side Skirt', severity: 'Medium',
    img: 'https://images.unsplash.com/photo-1589133907658-0056637e6f85?auto=format&fit=crop&q=80&w=400',
    description: 'Scraping and indentation along the passenger side lower rail.'
  },
  { 
    id: 3, plate: 'NY-4401', date: '2026-04-07', time: '04:30 PM', type: 'Minor', 
    location: 'Roof', severity: 'Low',
    img: 'https://images.unsplash.com/photo-1621905252507-b35242f8df02?auto=format&fit=crop&q=80&w=400',
    description: 'Minor scratching detected on roof surface, likely tree branch contact.'
  }
];

const dailySummary = [
  { day: 'Mon', count: 4 }, { day: 'Tue', count: 7 }, { day: 'Wed', count: 2 },
  { day: 'Thu', count: 5 }, { day: 'Fri', count: 8 }, { day: 'Sat', count: 1 },
];

export default function DamageLogPage({ darkMode }) {
  const [expandedId, setExpandedId] = useState(null);
  const [severityFilter, setSeverityFilter] = useState('All');
  const [reportModalLog, setReportModalLog] = useState(null); // Track which log is being reported

  // Dynamic Theme Palette
  const colors = useMemo(() => ({
    text: darkMode ? '#f8fafc' : '#1e293b',
    subText: darkMode ? '#94a3b8' : '#64748b',
    cardBg: darkMode ? '#1e293b' : '#ffffff',
    border: darkMode ? '#334155' : '#e2e8f0',
    accent: '#6366f1',
    bg: darkMode ? '#0f172a' : '#f8fafc',
    grid: darkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
    modalOverlay: 'rgba(0, 0, 0, 0.75)'
  }), [darkMode]);

  // Logic to filter logs
  const filteredLogs = initialLogs.filter(log => {
    if (severityFilter === 'Critical') return log.type === 'Critical';
    return true;
  });

  const toggleExpand = (id) => setExpandedId(expandedId === id ? null : id);

  const handleReportClick = (e, log) => {
    e.stopPropagation(); // Stop card from collapsing
    setReportModalLog(log);
  };

  const closeReport = () => setReportModalLog(null);

  return (
    <div style={{ 
      boxSizing: 'border-box', padding: '20px', backgroundColor: colors.bg, 
      minHeight: '100vh', transition: '0.3s background-color ease',
      fontFamily: 'Inter, system-ui, sans-serif'
    }}>
      
      {/* HEADER SECTION */}
      <div style={{ marginBottom: '40px' }}>
        <h1 style={{ color: colors.text, fontSize: '2rem', fontWeight: '800', margin: 0 }}>Damage Evidence Log</h1>
        <p style={{ color: colors.subText }}>Visual record of all structural anomalies detected</p>
      </div>

      {/* ANALYTICS SNAPSHOTS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginBottom: '40px' }}>
        <div style={{ ...glassCard, backgroundColor: colors.cardBg, border: `1px solid ${colors.border}` }}>
           <span style={{ color: colors.subText, fontSize: '0.75rem', fontWeight: 'bold', letterSpacing: '0.5px' }}>UNRESOLVED CRITICAL</span>
           <h2 style={{ color: '#ef4444', fontSize: '2.5rem', margin: '10px 0' }}>12</h2>
           <Badge label="Daily Avg: 2.4" color="#ef4444" />
        </div>

        <div style={{ ...glassCard, backgroundColor: colors.cardBg, flexGrow: 2, border: `1px solid ${colors.border}` }}>
          <span style={{ color: colors.subText, fontSize: '0.75rem', fontWeight: 'bold', letterSpacing: '0.5px' }}>INCIDENTS PER DAY</span>
          <div style={{ height: '120px', marginTop: '10px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySummary} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={colors.grid} />
                <YAxis stroke={colors.subText} fontSize={10} tickLine={false} axisLine={false} />
                <XAxis dataKey="day" stroke={colors.subText} fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  cursor={{ fill: colors.grid }}
                  labelFormatter={(value) => `Day: ${value}`}
                  contentStyle={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: '8px', color: colors.text }}
                />
                <Bar dataKey="count" radius={2} barSize={40}>
                  {dailySummary.map((entry, index) => (
                    <Cell key={index} fill={entry.count > 5 ? '#ef4444' : colors.accent} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* THE DAMAGE LOG FEED */}
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', alignItems: 'center' }}>
          <h3 style={{ color: colors.text }}>Chronological Feed</h3>
          <select 
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '8px', background: colors.cardBg, color: colors.text, border: `1px solid ${colors.border}`, cursor: 'pointer' }}
          >
            <option value="All">All severities</option>
            <option value="Critical">Critical Only</option>
          </select>
        </div>

        {filteredLogs.map((log) => (
          <div 
            key={log.id} 
            onClick={() => toggleExpand(log.id)}
            style={{ 
              ...logCard, backgroundColor: colors.cardBg, 
              border: `1px solid ${expandedId === log.id ? colors.accent : colors.border}`,
              cursor: 'pointer'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                <div style={{ textAlign: 'center', minWidth: '60px', borderRight: `1px solid ${colors.border}`, paddingRight: '20px' }}>
                  <div style={{ fontSize: '0.8rem', color: colors.subText }}>{log.date.split('-').slice(1).join('/')}</div>
                  <div style={{ fontWeight: 'bold', color: colors.text }}>{log.time}</div>
                </div>
                <div>
                  <div style={{ fontWeight: 'bold', color: colors.text, fontSize: '1.1rem' }}>{log.plate}</div>
                  <div style={{ color: colors.subText, fontSize: '0.85rem' }}>{log.location}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <span style={{ color: log.type === 'Critical' ? '#ef4444' : log.type === 'Moderate' ? '#f59e0b' : '#10b981', fontSize: '0.75rem', fontWeight: 'bold' }}>
                  {log.type.toUpperCase()}
                </span>
                <span style={{ color: colors.subText, transform: expandedId === log.id ? 'rotate(180deg)' : 'none', transition: '0.3s' }}>▼</span>
              </div>
            </div>

            {expandedId === log.id && (
              <div style={{ marginTop: '25px', display: 'flex', gap: '25px', borderTop: `1px solid ${colors.border}`, paddingTop: '20px' }}>
                <img src={log.img} alt="Evidence" style={{ width: '280px', height: '190px', borderRadius: '12px', objectFit: 'cover' }} />
                <div style={{ flex: 1 }}>
                  <h4 style={{ color: colors.text, margin: '0 0 10px 0' }}>Incident Analysis</h4>
                  <p style={{ color: colors.subText, fontSize: '0.95rem', lineHeight: '1.6' }}>{log.description}</p>
                  <div style={{ marginTop: '25px', display: 'flex', gap: '12px' }}>
                    <button onClick={(e) => handleReportClick(e, log)} style={actionBtn}>Generate Report</button>
                    <button onClick={(e) => e.stopPropagation()} style={{ ...actionBtn, backgroundColor: 'transparent', border: `1px solid ${colors.border}`, color: colors.text }}>Archive</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* REPORT MODAL */}
      {reportModalLog && (
        <div style={modalOverlayStyle}>
          <div style={{ ...glassCard, backgroundColor: colors.cardBg, width: '100%', maxWidth: '500px', border: `1px solid ${colors.border}`, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <h2 style={{ color: colors.text, margin: 0 }}>Incident Report</h2>
              <button onClick={closeReport} style={{ background: 'none', border: 'none', color: colors.subText, cursor: 'pointer', fontSize: '1.5rem' }}>&times;</button>
            </div>
            
            <p style={{ color: colors.subText, fontSize: '0.9rem', marginBottom: '20px' }}>
              Drafting report for <strong>{reportModalLog.plate}</strong>
            </p>

            <form onSubmit={(e) => { e.preventDefault(); alert("Report Saved Successfully!"); closeReport(); }} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div>
                <label style={{ display: 'block', color: colors.text, fontSize: '0.8rem', marginBottom: '5px', fontWeight: 'bold' }}>Inspector Name</label>
                <input required type="text" style={{ ...inputStyle, backgroundColor: colors.bg, color: colors.text, borderColor: colors.border }} placeholder="Enter name" />
              </div>

              <div>
                <label style={{ display: 'block', color: colors.text, fontSize: '0.8rem', marginBottom: '5px', fontWeight: 'bold' }}>Priority Action</label>
                <select style={{ ...inputStyle, backgroundColor: colors.bg, color: colors.text, borderColor: colors.border }}>
                  <option>Immediate Repair Required</option>
                  <option>Schedule for Maintenance</option>
                  <option>Monitor Only</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', color: colors.text, fontSize: '0.8rem', marginBottom: '5px', fontWeight: 'bold' }}>Notes</label>
                <textarea rows="4" style={{ ...inputStyle, backgroundColor: colors.bg, color: colors.text, borderColor: colors.border, resize: 'none' }} placeholder="Additional details..." />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="submit" style={{ ...actionBtn, flex: 1 }}>Submit Report</button>
                <button type="button" onClick={closeReport} style={{ ...actionBtn, backgroundColor: 'transparent', border: `1px solid ${colors.border}`, color: colors.text }}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Styled Helpers
const Badge = ({ label, color }) => (
  <span style={{ padding: '4px 12px', borderRadius: '20px', fontSize: '0.7rem', fontWeight: 'bold', backgroundColor: color + '22', color: color, border: `1px solid ${color}44`, width: 'fit-content' }}>
    {label}
  </span>
);

const glassCard = { padding: '25px', borderRadius: '20px', display: 'flex', flexDirection: 'column', transition: '0.3s' };
const logCard = { padding: '24px', borderRadius: '16px', marginBottom: '16px', transition: '0.3s' };
const actionBtn = { padding: '10px 20px', borderRadius: '10px', border: 'none', backgroundColor: '#6366f1', color: 'white', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem' };

const modalOverlayStyle = {
  position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
  backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'center',
  zIndex: 1000, padding: '20px', boxSizing: 'border-box'
};

const inputStyle = {
  width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid',
  boxSizing: 'border-box', outline: 'none', fontSize: '0.9rem'
};