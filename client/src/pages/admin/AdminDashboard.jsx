import { useEffect, useState } from 'react';
import {
  Users, GraduationCap, Building2, BookOpen, CalendarCheck, CreditCard, Activity,
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import api, { formatCurrency, formatDateTime } from '../../services/api';
import DashboardCard from '../../components/DashboardCard';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/dashboard').then((r) => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ display: 'grid', placeItems: 'center', padding: '4rem' }}><div className="spinner" /></div>;
  if (!data) return <div className="card">Unable to load admin analytics.</div>;

  const { stats, attendanceBreakdown, departmentDistribution, examPerformance, recentActivities } = data;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Admin Command Center</h1>
          <p>Live institutional metrics, attendance analytics, fee collection, and recent audit activities.</p>
        </div>
      </div>

      <div className="grid-4 mb-3">
        <DashboardCard label="Total Students" value={stats.total_students} subtitle={`${stats.pending_applications} new applications`} icon={Users} />
        <DashboardCard label="Total Faculty" value={stats.total_faculty} subtitle={`${stats.total_subjects} subjects assigned`} icon={GraduationCap} color="#7c3aed" bg="rgba(124,58,237,0.12)" />
        <DashboardCard label="Departments" value={stats.total_departments} subtitle={`${stats.total_courses} active courses`} icon={Building2} color="#0891b2" bg="rgba(8,145,178,0.12)" />
        <DashboardCard label="Fee Collection" value={formatCurrency(stats.total_fees_collected)} subtitle={`Pending: ${formatCurrency(stats.total_fees_pending)}`} icon={CreditCard} color="#059669" bg="var(--success-bg)" />
      </div>

      <div className="grid-2 mb-3">
        <div className="card">
          <h3 className="mb-2">Students & Faculty by Department</h3>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={departmentDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="code" stroke="var(--text-muted)" fontSize={12} />
                <YAxis stroke="var(--text-muted)" fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="students" name="Students" fill="#2563eb" radius={[6, 6, 0, 0]} />
                <Bar dataKey="faculty" name="Faculty" fill="#0b1e42" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="flex justify-between items-center mb-2">
            <h3 className="mb-0 flex items-center gap-2"><CalendarCheck size={18} color="#059669" /> Attendance Overview</h3>
            <span className="badge badge-success">{stats.attendance_percentage}% Avg</span>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={attendanceBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={58} outerRadius={92} paddingAngle={3}>
                  {attendanceBreakdown.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 className="mb-2 flex items-center gap-2"><BookOpen size={18} color="var(--royal-600)" /> Examination Performance (%)</h3>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={examPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="code" stroke="var(--text-muted)" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="var(--text-muted)" fontSize={12} />
                <Tooltip />
                <Bar dataKey="avg_score" name="Avg %" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 className="mb-2 flex items-center gap-2"><Activity size={18} color="var(--royal-600)" /> Recent Activities</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: 240, overflowY: 'auto' }}>
            {recentActivities.map((log) => (
              <div key={log.id} style={{ padding: '0.65rem 0.85rem', background: 'var(--bg-subtle)', borderRadius: 8, fontSize: '0.84rem' }}>
                <div className="flex justify-between gap-2">
                  <span className="badge badge-info">{log.action.replace(/_/g, ' ')}</span>
                  <span className="text-xs text-muted">{formatDateTime(log.created_at)}</span>
                </div>
                <div className="mt-1">{log.details}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
