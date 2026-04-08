import React from 'react';
import { 
  LineChart, Line, PieChart, Pie, Cell, 
  XAxis, YAxis, CartesianGrid, Tooltip, 
  Legend, ResponsiveContainer 
} from 'recharts';

// --- Updated Data for New Features ---
const volumeData = [
  { day: 'Mon', trucks: 45 }, { day: 'Tue', trucks: 52 },
  { day: 'Wed', trucks: 48 }, { day: 'Thu', trucks: 61 },
  { day: 'Fri', trucks: 55 }, { day: 'Sat', trucks: 20 },
  { day: 'Sun', trucks: 15 },
];

const damageStatusData = [
  { name: 'Good / Clean', value: 82 },
  { name: 'Damage Detected', value: 18 },
];

const recentAlerts = [
  { id: 1, plate: 'CA-7729', type: 'Critical', time: '10:42 AM' },
  { id: 2, plate: 'TX-9910', stroke: '#f59e0b', type: 'Moderate', time: '11:15 AM' },
];

export default function Analytics({ user, darkMode }) {
  if (!user?.is_admin) return <div className="page">Access Denied.</div>;

  const colors = {
    text: darkMode ? '#f8fafc' : '#1e293b',
    subText: darkMode ? '#94a3b8' : '#64748b',
    cardBg: darkMode ? '#1e293b' : '#ffffff',
    grid: darkMode ? '#334155' : '#e2e8f0',
    tooltipBg: darkMode ? '#0f172a' : '#ffffff',
  };

  const STATUS_COLORS = ['#10b981', '#ef4444'];

  return (
    <div className="analytics-page" style={{ padding: '20px', transition: '0.3s' }}>
      <h1 className="page__title" style={{ color: colors.text }}>Logistics & Evidence Analytics</h1>
      
      {/* --- FEATURE 1: NEW VITALS BAR (Top) --- */}
      <div style={{ display: 'flex', gap: '20px', marginBottom: '30px' }}>
        <div style={{ ...vitalsCard, backgroundColor: colors.cardBg }}>
          <span style={{ color: colors.subText, fontSize: '0.75rem', fontWeight: 'bold' }}>PEAK FLOW</span>
          <h2 style={{ color: colors.text, margin: '5px 0' }}>10:00 AM</h2>
        </div>
        <div style={{ ...vitalsCard, backgroundColor: colors.cardBg, borderLeft: '4px solid #6366f1' }}>
          <span style={{ color: colors.subText, fontSize: '0.75rem', fontWeight: 'bold' }}>AVG SPEED</span>
          <h2 style={{ color: '#6366f1', margin: '5px 0' }}>1.2s</h2>
        </div>
        <div style={{ ...vitalsCard, backgroundColor: colors.cardBg, borderLeft: '4px solid #f59e0b' }}>
          <span style={{ color: colors.subText, fontSize: '0.75rem', fontWeight: 'bold' }}>OCR CONFIDENCE</span>
          <h2 style={{ color: '#f59e0b', margin: '5px 0' }}>92.4%</h2>
        </div>
      </div>

      {/* --- OLD STYLE: 2-COLUMN GRID --- */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', 
        gap: '25px' 
      }}>
        
        {/* LEFT CARD: Volume Line Chart */}
        <div style={{ ...chartCard, backgroundColor: colors.cardBg }}>
          <h3 style={{ color: colors.text, marginBottom: '5px' }}>Truck Volume (Weekly)</h3>
          <p style={{ color: colors.subText, fontSize: '0.85rem', marginBottom: '25px' }}>Total units processed per day</p>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={volumeData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={colors.grid} />
              <XAxis dataKey="day" stroke={colors.subText} tick={{fill: colors.subText, fontSize: 12}} axisLine={false} />
              <YAxis stroke={colors.subText} tick={{fill: colors.subText, fontSize: 12}} axisLine={false} />
              <Tooltip contentStyle={{backgroundColor: colors.tooltipBg, border: 'none', borderRadius: '8px', color: colors.text}} />
              <Line type="monotone" dataKey="trucks" stroke="#6366f1" strokeWidth={4} dot={{r: 6, fill: '#6366f1', stroke: colors.cardBg}} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* RIGHT CARD: Health Pie + Exceptions List */}
        <div style={{ ...chartCard, backgroundColor: colors.cardBg }}>
          <h3 style={{ color: colors.text, marginBottom: '5px' }}>Fleet Health & Alerts</h3>
          <p style={{ color: colors.subText, fontSize: '0.85rem', marginBottom: '15px' }}>Trailer condition and recent damage</p>
          
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={damageStatusData} innerRadius={60} outerRadius={85} paddingAngle={8} dataKey="value" stroke="none">
                {damageStatusData.map((_, index) => <Cell key={index} fill={STATUS_COLORS[index]} />)}
              </Pie>
              <Tooltip />
              <Legend verticalAlign="bottom" height={36} wrapperStyle={{ color: colors.text }} />
            </PieChart>
          </ResponsiveContainer>

          {/* --- FEATURE 2: RECENT EXCEPTIONS (Inside the Right Card) --- */}
          <div style={{ marginTop: '20px', borderTop: `1px solid ${colors.grid}`, paddingTop: '15px' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 'bold', color: colors.subText }}>RECENT EXCEPTIONS</span>
            {recentAlerts.map(alert => (
              <div key={alert.id} style={{ 
                display: 'flex', justifyContent: 'space-between', padding: '8px 0', 
                borderBottom: `1px solid ${colors.grid}`, fontSize: '0.85rem' 
              }}>
                <span style={{ color: colors.text, fontWeight: 'bold' }}>{alert.plate}</span>
                <span style={{ color: alert.type === 'Critical' ? '#ef4444' : '#f59e0b' }}>{alert.type}</span>
                <span style={{ color: colors.subText }}>{alert.time}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

const vitalsCard = { flex: 1, padding: '20px', borderRadius: '16px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', transition: '0.3s' };
const chartCard = { padding: '30px', borderRadius: '24px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', transition: '0.3s' };