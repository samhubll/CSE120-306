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
  const [severityFilter, setSeverityFilter] = useState('All'); // State for the filter

  // Dynamic Theme Palette
  const colors = useMemo(() => ({
    text: darkMode ? '#f8fafc' : '#1e293b',
    subText: darkMode ? '#94a3b8' : '#64748b',
    cardBg: darkMode ? '#1e293b' : '#ffffff',
    border: darkMode ? '#334155' : '#e2e8f0',
    accent: '#6366f1',
    bg: darkMode ? '#0f172a' : '#f8fafc',
    grid: darkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
    chartTooltip: darkMode ? '#1e293b' : '#ffffff'
  }), [darkMode]);

  // Logic to filter logs based on dropdown selection
  const filteredLogs = initialLogs.filter(log => {
    if (severityFilter === 'Critical') return log.type === 'Critical';
    return true; // Return all for "All severities"
  });

  const toggleExpand = (id) => setExpandedId(expandedId === id ? null : id);

  return (
    <div style={{ 
      boxSizing: 'border-box',
      padding: '20px', 
      backgroundColor: colors.bg, 
      minHeight: '100vh', 
      transition: '0.3s background-color ease',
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
           <div style={{ display: 'flex', gap: '10px' }}>
              <Badge label="Daily Avg: 2.4" color="#ef4444" />
           </div>
        </div>

        <div style={{ ...glassCard, backgroundColor: colors.cardBg, flexGrow: 2, border: `1px solid ${colors.border}` }}>
          <span style={{ color: colors.subText, fontSize: '0.75rem', fontWeight: 'bold', letterSpacing: '0.5px' }}>INCIDENTS PER DAY</span>
          <div style={{ height: '120px', marginTop: '10px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySummary} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={colors.grid} />
                <YAxis stroke={colors.subText} fontSize={0} tickLine={false} axisLine={false} />
                <XAxis dataKey="day" stroke={colors.subText} fontSize={13} tickLine={false} axisLine={false} />
                <Tooltip 
                  cursor={{ fill: colors.grid }}
                  labelFormatter={(value) => `Day: ${value}`}
                  contentStyle={{ 
                    backgroundColor: colors.cardBg, 
                    border: `1px solid ${colors.border}`, 
                    borderRadius: '8px', 
                    color: colors.text,
                    fontSize: '12px'
                  }}
                  itemStyle={{ color: colors.accent }}
                />
                <Bar dataKey="count" radius={2} barSize={70}>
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
            style={{ 
              padding: '8px 12px', borderRadius: '8px', 
              background: colors.cardBg, color: colors.text, 
              border: `1px solid ${colors.border}`, outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="All">All severities</option>
            <option value="Critical">Critical Only</option>
          </select>
        </div>

        {/* MAPPING FILTERED LOGS */}
        {filteredLogs.map((log) => (
          <div 
            key={log.id} 
            onClick={() => toggleExpand(log.id)}
            style={{ 
              ...logCard, 
              backgroundColor: colors.cardBg, 
              border: `1px solid ${expandedId === log.id ? colors.accent : colors.border}`,
              cursor: 'pointer'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                <div style={{ 
                    textAlign: 'center', minWidth: '60px', 
                    borderRight: `1px solid ${colors.border}`, paddingRight: '20px' 
                }}>
                  <div style={{ fontSize: '0.8rem', color: colors.subText }}>{log.date.split('-').slice(1).join('/')}</div>
                  <div style={{ fontWeight: 'bold', color: colors.text }}>{log.time}</div>
                </div>
                <div>
                  <div style={{ fontWeight: 'bold', color: colors.text, fontSize: '1.1rem' }}>{log.plate}</div>
                  <div style={{ color: colors.subText, fontSize: '0.85rem' }}>{log.location}</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <span style={{ 
                  color: log.type === 'Critical' ? '#ef4444' : log.type === 'Moderate' ? '#f59e0b' : '#10b981', 
                  fontSize: '0.75rem', fontWeight: 'bold', letterSpacing: '1px' 
                }}>
                  {log.type.toUpperCase()}
                </span>
                <span style={{ 
                  color: colors.subText, 
                  transform: expandedId === log.id ? 'rotate(180deg)' : 'none', 
                  transition: '0.3s' 
                }}>▼</span>
              </div>
            </div>

            {expandedId === log.id && (
              <div style={{ 
                marginTop: '25px', display: 'flex', gap: '25px', 
                borderTop: `1px solid ${colors.border}`, paddingTop: '20px'
              }}>
                <img 
                  src={log.img} 
                  alt="Damage Evidence" 
                  style={{ 
                    width: '280px', height: '190px', borderRadius: '12px', 
                    objectFit: 'cover', boxShadow: '0 8px 20px rgba(0,0,0,0.2)' 
                  }} 
                />
                <div style={{ flex: 1 }}>
                  <h4 style={{ color: colors.text, margin: '0 0 10px 0' }}>Incident Analysis</h4>
                  <p style={{ color: colors.subText, fontSize: '0.95rem', lineHeight: '1.6' }}>{log.description}</p>
                  <div style={{ marginTop: '25px', display: 'flex', gap: '12px' }}>
                    <button style={actionBtn}>Generate Report</button>
                    <button style={{ 
                      ...actionBtn, 
                      backgroundColor: 'transparent', 
                      border: `1px solid ${colors.border}`, 
                      color: colors.text 
                    }}>Archive</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}

        {/* Empty State */}
        {filteredLogs.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px', color: colors.subText }}>
            No incidents match the selected filter.
          </div>
        )}
      </div>
    </div>
  );
}

// Styled Helpers
const Badge = ({ label, color }) => (
  <span style={{ 
    padding: '4px 12px', borderRadius: '20px', fontSize: '0.7rem', fontWeight: 'bold',
    backgroundColor: color + '22', color: color, border: `1px solid ${color}44`
  }}>
    {label}
  </span>
);

const glassCard = { padding: '25px', borderRadius: '20px', boxShadow: '0 4px 20px -5px rgba(0,0,0,0.1)', display: 'flex', flexDirection: 'column', justifyContent: 'center', transition: '0.3s' };
const logCard = { padding: '24px', borderRadius: '16px', marginBottom: '16px', transition: '0.3s', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' };
const actionBtn = { padding: '10px 20px', borderRadius: '10px', border: 'none', backgroundColor: '#6366f1', color: 'white', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem', transition: '0.2s' };