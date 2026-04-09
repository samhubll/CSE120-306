import React, { useState } from 'react';
import { 
  LineChart, Line, PieChart, Pie, Cell, 
  XAxis, YAxis, CartesianGrid, Tooltip, 
  Legend, ResponsiveContainer 
} from 'recharts';

// --- 1. DATA OBJECTS (Moved outside to prevent re-renders on every save) ---
const dataByRange = {
  Day: {
    volume: [
      { day: '08:00', trucks: 5 }, { day: '10:00', trucks: 12 }, 
      { day: '12:00', trucks: 8 }, { day: '14:00', trucks: 15 },
      { day: '16:00', trucks: 10 }, { day: '18:00', trucks: 14 }, 
      { day: '20:00', trucks: 6 }
    ],
    vitals: { peak: '02:00 PM', avgDamage: '1.1s', rate: '94.2%' },
    alerts: [{ id: 1, plate: 'CA-7729', type: 'Critical', time: '10:42 AM' }]
  },
  Week: {
    volume: [
      { day: 'Mon', trucks: 45 }, { day: 'Tue', trucks: 52 }, 
      { day: 'Wed', trucks: 48 }, { day: 'Thu', trucks: 61 }, 
      { day: 'Fri', trucks: 55 }, { day: 'Sat', trucks: 30 }, 
      { day: 'Sun', trucks: 25 }
    ],
    vitals: { peak: 'Thursday', avgDamage: '1.2s', rate: '92.4%' },
    alerts: [{ id: 1, plate: 'CA-7729', type: 'Critical', time: 'Mon' }, { id: 2, plate: 'TX-9910', type: 'Moderate', time: 'Wed' }]
  },
  Month: {
    volume: [{ day: 'Week 1', trucks: 220 }, { day: 'Week 2', trucks: 190 }, { day: 'Week 3', trucks: 310 }, { day: 'Week 4', trucks: 250 }],
    vitals: { peak: 'Week 3', avgDamage: '1.4s', rate: '89.1%' },
    alerts: [{ id: 1, plate: 'NY-1234', type: 'Critical', time: 'Oct 12' }]
  }
};

const damageStatusData = [
  { name: 'Clean', value: 75 },
  { name: 'Scratches', value: 15 },
  { name: 'Dents/Major', value: 10 },
];

const STATUS_COLORS = ['#10b981', '#f59e0b', '#ef4444'];

// --- 2. HELPER COMPONENTS (Named functions at the top level for better HMR) ---
function VitalsCard({ title, value, color, border, colors }) {
  return (
    <div style={{ 
      flex: 1, padding: '20px', borderRadius: '16px', 
      backgroundColor: colors.cardBg, 
      borderLeft: border ? `4px solid ${border}` : 'none',
      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
    }}>
      <span style={{ color: colors.subText, fontSize: '0.7rem', fontWeight: 'bold', letterSpacing: '0.5px' }}>{title}</span>
      <h2 style={{ color: color, margin: '5px 0', fontSize: '1.5rem' }}>{value}</h2>
    </div>
  );
}

const CHART_CARD_STYLE = { 
  padding: '30px', 
  borderRadius: '24px', 
  boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)', 
  transition: '0.3s' 
};

// --- 3. MAIN COMPONENT ---
export default function DamageAnalytics({ user, darkMode }) {
  const [timeRange, setTimeRange] = useState('Week');

  // If you are testing HMR, you can temporarily comment this out if user isn't loading yet
  if (!user?.is_admin) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: darkMode ? '#fff' : '#000' }}>
        <h2>Access Denied</h2>
        <p>Please log in as an admin to view Damage Intelligence analytics.</p>
      </div>
    );
  }

  const colors = {
    text: darkMode ? '#f8fafc' : '#1e293b',
    subText: darkMode ? '#94a3b8' : '#64748b',
    cardBg: darkMode ? '#1e293b' : '#ffffff',
    grid: darkMode ? '#334155' : '#e2e8f0',
    tooltipBg: darkMode ? '#0f172a' : '#ffffff',
    accent: '#6366f1'
  };

  const currentData = dataByRange[timeRange];

  return (
    <div className="analytics-page" style={{ 
      boxSizing: 'border-box',
      padding: '20px', 
      transition: '0.3s', 
      backgroundColor: darkMode ? '#0f172a' : '#f8fafc', 
      minHeight: '100vh' 
    }}>
      
      {/* HEADER & FILTER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <h1 style={{ color: colors.text, margin: 0, fontSize: '2rem' }}>Logistics & Evidence Analytics</h1>
          <p style={{ color: colors.subText, margin: '5px 0 0 0' }}>Monitoring structural integrity & claim evidence</p>
        </div>
        
        <div style={{ display: 'flex', background: colors.cardBg, padding: '4px', borderRadius: '12px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
          {['Day', 'Week', 'Month'].map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              style={{
                padding: '8px 16px',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: 'bold',
                transition: '0.2s',
                backgroundColor: timeRange === range ? colors.accent : 'transparent',
                color: timeRange === range ? '#fff' : colors.subText,
              }}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      {/* VITALS BAR */}
      <div style={{ display: 'flex', gap: '20px', marginBottom: '30px' }}>
        <VitalsCard title="PEAK INCIDENT TIME" value={currentData.vitals.peak} color={colors.text} colors={colors} />
        <VitalsCard title="AVG DETECTION TIME" value={currentData.vitals.avgDamage} color={colors.accent} border="#6366f1" colors={colors} />
        <VitalsCard title="DETECTION ACCURACY" value={currentData.vitals.rate} color="#f59e0b" border="#f59e0b" colors={colors} />
      </div>

      {/* MAIN CHARTS GRID */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '25px' }}>
        
        {/* LEFT: Damage Trends */}
        <div style={{ ...CHART_CARD_STYLE, backgroundColor: colors.cardBg }}>
          <h3 style={{ color: colors.text, marginBottom: '5px' }}>Damage Frequency ({timeRange})</h3>
          <p style={{ color: colors.subText, fontSize: '0.85rem', marginBottom: '25px' }}>Total damage events detected by AI</p>
          <div style={{ width: '100%', height: 300 }}> {/* Added explicit wrapper for Recharts */}
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={currentData.volume}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={colors.grid} />
                <XAxis dataKey="day" stroke={colors.subText} tick={{fill: colors.subText, fontSize: 12}} axisLine={false} />
                <YAxis stroke={colors.subText} tick={{fill: colors.subText, fontSize: 12}} axisLine={false} />
                <Tooltip contentStyle={{backgroundColor: colors.tooltipBg, border: 'none', borderRadius: '8px', color: colors.text}} />
                <Line type="monotone" dataKey="trucks" stroke={colors.accent} strokeWidth={4} dot={{r: 6, fill: colors.accent, stroke: colors.cardBg}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* RIGHT: Breakdown & Log */}
        <div style={{ ...CHART_CARD_STYLE, backgroundColor: colors.cardBg }}>
          <h3 style={{ color: colors.text, marginBottom: '5px' }}>Severity Distribution</h3>
          <div style={{ width: '100%', height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={damageStatusData} innerRadius={50} outerRadius={70} paddingAngle={8} dataKey="value" stroke="none">
                  {damageStatusData.map((_, index) => <Cell key={index} fill={STATUS_COLORS[index]} />)}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="middle" align="right" layout="vertical" wrapperStyle={{ color: colors.text }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* LOG LIST */}
          <div style={{ marginTop: '20px', borderTop: `1px solid ${colors.grid}`, paddingTop: '15px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: colors.subText, letterSpacing: '1px' }}>LATEST INCIDENT LOGS</span>
            {currentData.alerts.map(alert => (
              <div key={alert.id} style={{ 
                display: 'flex', justifyContent: 'space-between', padding: '12px 0', 
                borderBottom: `1px solid ${colors.grid}`, fontSize: '0.85rem' 
              }}>
                <span style={{ color: colors.text, fontWeight: 'bold' }}>{alert.plate}</span>
                <span style={{ 
                    padding: '2px 8px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 'bold',
                    backgroundColor: alert.type === 'Critical' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                    color: alert.type === 'Critical' ? '#ef4444' : '#f59e0b' 
                }}>
                    {alert.type.toUpperCase()}
                </span>
                <span style={{ color: colors.subText }}>{alert.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}