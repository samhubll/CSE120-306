import React, { useState, useEffect} from 'react';
import { 
  LineChart, Line, PieChart, Pie, Cell, 
  XAxis, YAxis, CartesianGrid, Tooltip, 
  Legend, ResponsiveContainer 
} from 'recharts';
import './styles/Analytics.css';

const STATUS_COLORS = {
  Critical: '#ef4444',
  Moderate: '#f59e0b',
  Clean:    '#10b981',
};


function VitalsCard({ title, value, color, border, colors }) {
  return (
    <div
      className="vitals-card"
      style={{
        backgroundColor: colors.cardBg,
        borderLeft: border ? `4px solid ${border}` : 'none',
      }}
    >
      <span className="vitals-card__label" style={{ color: colors.subText }}>
        {title}
      </span>
      <h2 className="vitals-card__value" style={{ color }}>
        {value}
      </h2>
    </div>
  );
}

export default function DamageAnalytics({ user, darkMode }) {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('Week');

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/analytics/damage?range=${timeRange.toLowerCase()}`,
          {
            credentials: 'include',
          }
        );
        const data = await res.json();
        setAnalytics(data);
      } catch (err) {
        console.error("Failed to load analytics:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, [timeRange]);

  if (!user?.is_admin) {
    return (
      <div className="state-page">
        <h2>Access Denied</h2>
        <p>Please log in as an admin to view Damage Intelligence analytics.</p>
      </div>
    );
  }

  if (loading || !analytics) {
    return (
      <div className="state-page">
        <h2>Loading analytics...</h2>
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

  return (
    <div
      className="analytics-page"
      style={{ backgroundColor: darkMode ? '#0f172a' : '#f8fafc' }}
    >
      {/* HEADER & FILTER */}
      <div className="analytics-header">
        <div>
          <h1 className="analytics-title" style={{ color: colors.text }}>
            Logistics & Evidence Analytics
          </h1>
          <p className="analytics-subtitle" style={{ color: colors.subText }}>
            Monitoring structural integrity & claim evidence
          </p>
        </div>

        <div className="time-range-toggle" style={{ background: colors.cardBg }}>
          {['Day', 'Week', 'Month'].map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className="time-range-btn"
              style={{
                backgroundColor: timeRange === range ? colors.accent : 'transparent',
                color:           timeRange === range ? '#fff' : colors.subText,
              }}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      {/* VITALS BAR */}
      <div className="vitals-bar">
        <VitalsCard
          title="PEAK INCIDENT TIME"
          value={analytics.vitals?.peak}
          color={colors.text}
          colors={colors}
        />
        <VitalsCard
          title="AVG DETECTION TIME"
          value={analytics.vitals?.avg_detection_time + 's'}
          color={colors.accent}
          border="#6366f1"
          colors={colors}
        />
        <VitalsCard
          title="DETECTION ACCURACY"
          value={analytics.vitals?.accuracy + '%'}
          color="#f59e0b"
          border="#f59e0b"
          colors={colors}
        />
      </div>

      {/* MAIN CHARTS GRID */}
      <div className="charts-grid">

        {/* LEFT: Damage Trends */}
        <div className="chart-card" style={{ backgroundColor: colors.cardBg }}>
          <h3 className="chart-card__title" style={{ color: colors.text }}>
            Damage Frequency ({timeRange})
          </h3>
          <p className="chart-card__subtitle" style={{ color: colors.subText }}>
            Total damage events detected by AI
          </p>
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.volume}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={colors.grid} />
                <XAxis dataKey="day" stroke={colors.subText} tick={{ fill: colors.subText, fontSize: 12 }} axisLine={false} />
                <YAxis stroke={colors.subText} tick={{ fill: colors.subText, fontSize: 12 }} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: colors.tooltipBg, border: 'none', borderRadius: '8px', color: colors.text }} />
                <Line type="monotone" dataKey="trucks" stroke={colors.accent} strokeWidth={4} dot={{ r: 6, fill: colors.accent, stroke: colors.cardBg }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* RIGHT: Breakdown & Log */}
        <div className="chart-card" style={{ backgroundColor: colors.cardBg }}>
          <h3 className="chart-card__title" style={{ color: colors.text }}>
            Severity Distribution
          </h3>
          <div className="pie-wrapper">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={analytics.breakdown} innerRadius={50} outerRadius={70} paddingAngle={8} dataKey="value" stroke="none">
                  {analytics.breakdown.map((entry, index) => (
                    <Cell key={index} fill={STATUS_COLORS[entry.name] ?? '#94a3b8'} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="middle" align="right" layout="vertical" wrapperStyle={{ color: colors.text }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* LOG LIST */}
          <div
            className="incident-log"
            style={{ borderTop: `1px solid ${colors.grid}` }}
          >
            <span className="incident-log__heading" style={{ color: colors.subText }}>
              LATEST INCIDENT LOGS
            </span>

            {analytics.alerts.map(alert => (
              <div
                key={alert.id}
                className="incident-row"
                style={{ borderBottom: `1px solid ${colors.grid}` }}
              >
                <span className="incident-row__plate" style={{ color: colors.text }}>
                  {alert.plate}
                </span>
                <span className={`incident-row__badge incident-row__badge--${alert.type === 'Critical' ? 'critical' : 'moderate'}`}>
                  {alert.type.toUpperCase()}
                </span>
                <span style={{ color: colors.subText }}>
                  {alert.time}
                </span>
              </div>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
}