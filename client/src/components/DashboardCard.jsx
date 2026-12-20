export default function DashboardCard({ label, value, subtitle, icon: Icon, color = '#1d4ed8', bg = 'var(--royal-50)' }) {
  return (
    <div className="stat-card card-hover">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {subtitle && <div className="stat-sub">{subtitle}</div>}
      </div>
      {Icon && (
        <div className="stat-icon" style={{ background: bg, color }}>
          <Icon size={22} />
        </div>
      )}
    </div>
  );
}
