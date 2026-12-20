import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Users, CalendarCheck, ClipboardList, MessageSquare, Bell } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import api, { formatDate } from '../../services/api';
import DashboardCard from '../../components/DashboardCard';
import Avatar from '../../components/Avatar';
import StatusBadge from '../../components/StatusBadge';

export default function FacultyDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/faculty/me/dashboard').then((r) => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ display: 'grid', placeItems: 'center', padding: '4rem' }}><div className="spinner" /></div>;
  if (!data) return <div className="card">Unable to load faculty dashboard.</div>;

  const { profile, stats, subjects, assignments, notices } = data;

  return (
    <div>
      <div
        className="card mb-3 flex items-center justify-between flex-wrap gap-3"
        style={{ background: 'linear-gradient(135deg, var(--navy-950), var(--royal-700))', color: '#fff', border: 'none' }}
      >
        <div className="flex items-center gap-3">
          <Avatar name={profile.full_name} src={profile.avatar_url} size={64} />
          <div>
            <h1 style={{ color: '#fff', fontSize: '1.55rem', marginBottom: '0.2rem' }}>Welcome, {profile.full_name}</h1>
            <div className="text-sm" style={{ color: '#dbeafe' }}>
              {profile.designation} · {profile.department_name || 'Faculty'} · ID: {profile.employee_code}
            </div>
          </div>
        </div>
        <Link to="/faculty/connect" className="btn btn-white btn-sm">
          <MessageSquare size={16} /> Campus Connect {stats.unreadMessages > 0 && `(${stats.unreadMessages})`}
        </Link>
      </div>

      <div className="grid-4 mb-3">
        <DashboardCard label="Assigned Subjects" value={stats.assignedSubjects} subtitle="Active semester" icon={BookOpen} />
        <DashboardCard label="Total Students" value={stats.totalStudents} subtitle="Enrolled in classes" icon={Users} color="#7c3aed" bg="rgba(124,58,237,0.12)" />
        <DashboardCard label="Avg Attendance" value={`${stats.averageAttendance}%`} subtitle="Across your subjects" icon={CalendarCheck} color="#059669" bg="var(--success-bg)" />
        <DashboardCard label="Active Assignments" value={stats.activeAssignments} subtitle="Open submissions" icon={ClipboardList} color="#d97706" bg="var(--warning-bg)" />
      </div>

      <div className="grid-2 mb-3">
        <div className="card">
          <h3 className="mb-2">Students per Subject</h3>
          {subjects.length > 0 ? (
            <div style={{ width: '100%', height: 240 }}>
              <ResponsiveContainer>
                <BarChart data={subjects}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="code" stroke="var(--text-muted)" fontSize={12} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="student_count" name="Students" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="text-sm text-muted">No subjects assigned yet.</p>}
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <h3 className="mb-0">Recent Assignments</h3>
            <Link to="/faculty/assignments" className="text-sm fw-600" style={{ color: 'var(--royal-600)' }}>Manage</Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {assignments.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-2" style={{ padding: '0.7rem', background: 'var(--bg-subtle)', borderRadius: 10 }}>
                <div>
                  <div className="fw-600 text-sm">{a.title}</div>
                  <div className="text-xs text-muted">{a.subject_code} · Due {formatDate(a.due_date)}</div>
                </div>
                <span className="badge badge-info">{a.submission_count} submissions</span>
              </div>
            ))}
            {assignments.length === 0 && <p className="text-sm text-muted">No assignments yet.</p>}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-2">
          <h3 className="flex items-center gap-2 mb-0"><Bell size={18} color="var(--royal-600)" /> Recent Notices</h3>
          <Link to="/faculty/notices" className="text-sm fw-600" style={{ color: 'var(--royal-600)' }}>Post / View All</Link>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          {notices.map((n) => (
            <div key={n.id} style={{ padding: '0.75rem 1rem', border: '1px solid var(--border-color)', borderRadius: 10 }}>
              <div className="flex items-center justify-between mb-1">
                <StatusBadge status="enrolled" label={n.category} />
                <span className="text-xs text-muted">{formatDate(n.created_at)}</span>
              </div>
              <div className="fw-600 text-sm">{n.title}</div>
              <div className="text-sm text-muted">{n.content}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
