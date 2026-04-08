import React, { useState } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell 
} from 'recharts';

// --- Mock Data for the Log ---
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

// Data for the mini-chart
const dailySummary = [
  { day: 'Mon', count: 4 }, { day: 'Tue', count: 7 }, { day: 'Wed', count: 2 },
  { day: 'Thu', count: 5 }, { day: 'Fri', count: 8 }, { day: 'Sat', count: 1 },
];

export default function DamageLogPage({ darkMode }) {
  const [expandedId, setExpandedId] = useState(null);
  const [filter, setFilter] = useState('All');

  const colors = {
    text: darkMode ? '#f8fafc' : '#1e293b',
    subText: darkMode ? '#94a3b8' : '#64748b',
    cardBg: darkMode ? '#1e293b' : '#ffffff',
    border: darkMode ? '#334155' : '#e2e8f0',
    accent: '#6366f1',
    bg: darkMode ? '#0f172a' : '#f8fafc'
  };

  const toggleExpand = (id) => setExpandedId(expandedId === id ? null : id);

  return (
    <div style={{ padding: '30px', backgroundColor: colors.bg, minHeight: '100vh', transition: '0.3s' }}>
      
      {/* HEADER SECTION */}
      <div style={{ marginBottom: '40px' }}>
        <h1 style={{ color: colors.text, fontSize: '2rem', fontWeight: '800', margin: 0 }}>Damage Evidence Log</h1>
        <p style={{ color: colors.subText }}>Visual record of all structural anomalies detected</p>
      </div>

      {/* ANALYTICS SNAPSHOTS (The "Top Bar") */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginBottom: '40px' }}>
        
        {/* Vitals */}
        <div style={{ ...glassCard, backgroundColor: colors.cardBg }}>
           <span style={{ color: colors.subText, fontSize: '0.75rem', fontWeight: 'bold' }}>UNRESOLVED CRITICAL</span>
           <h2 style={{ color: '#ef4444', fontSize: '2.5rem', margin: '10px 0' }}>12</h2>
           <div style={{ display: 'flex', gap: '10px' }}>
              <Badge label="Daily Avg: 2.4" color="#ef4444" opacity="0.1" />
           </div>
        </div>

        {/* Small Trend Chart */}
        <div style={{ ...glassCard, backgroundColor: colors.cardBg, flexGrow: 2 }}>
          <span style={{ color: colors.subText, fontSize: '0.75rem', fontWeight: 'bold' }}>INCIDENTS PER DAY</span>
          <div style={{ height: '80px', marginTop: '10px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySummary}>
                <Bar dataKey="count" radius={"2px"}>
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
          <select style={{ padding: '8px', borderRadius: '8px', background: colors.cardBg, color: colors.text, border: `1px solid ${colors.border}` }}>
            <option>All severities</option>
            <option>Critical Only</option>
          </select>
        </div>

        {initialLogs.map((log) => (
          <div 
            key={log.id} 
            onClick={() => toggleExpand(log.id)}
            style={{ 
              ...logCard, 
              backgroundColor: colors.cardBg, 
              borderColor: expandedId === log.id ? colors.accent : colors.border,
              cursor: 'pointer'
            }}
          >
            {/* Collapsed View (The "Header") */}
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
                <span style={{ 
                  color: log.type === 'Critical' ? '#ef4444' : '#f59e0b', 
                  fontSize: '0.8rem', fontWeight: 'bold', letterSpacing: '1px' 
                }}>
                  {log.type.toUpperCase()}
                </span>
                <span style={{ color: colors.subText, transform: expandedId === log.id ? 'rotate(180deg)' : 'none', transition: '0.3s' }}>
                  ▼
                </span>
              </div>
            </div>

            {/* Expanded View (The Evidence) */}
            {expandedId === log.id && (
              <div style={{ marginTop: '25px', display: 'flex', gap: '25px', borderTop: `1px solid ${colors.border}`, paddingTop: '20px' }}>
                <img 
                  src={log.img} 
                  alt="Damage Evidence" 
                  style={{ width: '250px', height: '180px', borderRadius: '12px', objectFit: 'cover', boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }} 
                />
                <div style={{ flex: 1 }}>
                  <h4 style={{ color: colors.text, margin: '0 0 10px 0' }}>Incident Analysis</h4>
                  <p style={{ color: colors.subText, fontSize: '0.9rem', lineHeight: '1.5' }}>{log.description}</p>
                  <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
                    <button style={actionBtn}>Generate Report</button>
                    <button style={{ ...actionBtn, backgroundColor: 'transparent', border: `1px solid ${colors.border}`, color: colors.text }}>Archive</button>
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

// Styled Helpers
const Badge = ({ label, color, opacity }) => (
  <span style={{ 
    padding: '4px 10px', borderRadius: '20px', fontSize: '0.7rem', fontWeight: 'bold',
    backgroundColor: color + '1A', color: color 
  }}>
    {label}
  </span>
);

const glassCard = { padding: '25px', borderRadius: '20px', boxShadow: '0 4px 20px -5px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', justifyContent: 'center' };
const logCard = { padding: '20px', borderRadius: '16px', marginBottom: '15px', border: '2px solid transparent', transition: '0.2s', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' };
const actionBtn = { padding: '8px 16px', borderRadius: '8px', border: 'none', backgroundColor: '#6366f1', color: 'white', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem' };