import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck, BookOpen, ClipboardList, CreditCard, Award, Bell, MessageSquare,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import api, { formatCurrency, formatDate } from '../../services/api';
import DashboardCard from '../../components/DashboardCard';
import Avatar from '../../components/Avatar';
import StatusBadge from '../../components/StatusBadge';

export default function StudentDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/students/me/dashboard')
      .then((r) => setData(r.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ display: 'grid', placeItems: 'center', padding: '4rem' }}><div className="spinner" /></div>;
  if (!data) return <div className="card">Unable to load student dashboard.</div>;

  const { profile, stats, latestResults, assignments, notices } = data;
  const chartData = latestResults.map((r) => ({
    subject: r.subject_code,
    score: r.max_marks > 0 ? Math.round((Number(r.marks_obtained) / Number(r.max_marks)) * 100) : 0,
  }));

  return (
    <div>
      {/* Welcome Banner */}
      <div
        className="card mb-3 flex items-center justify-between flex-wrap gap-3"
        style={{ background: 'linear-gradient(135deg, var(--navy-950), var(--royal-700))', color: '#fff', border: 'none' }}
      >
        <div className="flex items-center gap-3">
          <Avatar name={profile.full_name} src={profile.avatar_url} size={64} />
          <div>
            <h1 style={{ color: '#fff', fontSize: '1.55rem', marginBottom: '0.25rem' }}>
              Welcome back, {profile.full_name}!
            </h1>
            <div className="flex flex-wrap gap-3 text-sm" style={{ color: '#dbeafe' }}>
              <span><strong>Student ID:</strong> {profile.student_code}</span>
              <span><strong>Hall Ticket:</strong> {profile.hall_ticket_no}</span>
              <span><strong>Program:</strong> {profile.course_name || 'Unassigned'} {profile.branch ? `(${profile.branch})` : ''}</span>
              <span><strong>Year:</strong> {profile.academic_year}</span>
            </div>
          </div>
        </div>
        <Link to="/student/connect" className="btn btn-white btn-sm">
          <MessageSquare size={16} /> Campus Connect {stats.unreadMessages > 0 && `(${stats.unreadMessages})`}
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid-4 mb-3">
        <DashboardCard
          label="Attendance"
          value={`${stats.attendancePercentage}%`}
          subtitle={`${stats.attendedClasses} / ${stats.totalClasses} classes`}
          icon={CalendarCheck}
          color={stats.attendancePercentage >= 75 ? '#059669' : '#dc2626'}
          bg={stats.attendancePercentage >= 75 ? 'var(--success-bg)' : 'var(--danger-bg)'}
        />
        <DashboardCard
          label="Enrolled Subjects"
          value={stats.enrolledSubjects}
          subtitle={`Semester ${profile.current_semester}`}
          icon={BookOpen}
        />
        <DashboardCard
          label="Pending Assignments"
          value={stats.pendingAssignments}
          subtitle="Awaiting submission"
          icon={ClipboardList}
          color="#d97706"
          bg="var(--warning-bg)"
        />
        <DashboardCard
          label="Fee Balance"
          value={formatCurrency(stats.pendingFees)}
          subtitle={`Status: ${stats.feeStatus.toUpperCase()}`}
          icon={CreditCard}
          color={stats.pendingFees === 0 ? '#059669' : '#dc2626'}
          bg={stats.pendingFees === 0 ? 'var(--success-bg)' : 'var(--danger-bg)'}
        />
      </div>

      <div className="grid-2 mb-3">
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <h3 className="flex items-center gap-2 mb-0"><Award size={18} color="var(--royal-600)" /> Latest Exam Scores (%)</h3>
            <Link to="/student/results" className="text-sm fw-600" style={{ color: 'var(--royal-600)' }}>All Results</Link>
          </div>
          {chartData.length > 0 ? (
            <div style={{ width: '100%', height: 240 }}>
              <ResponsiveContainer>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="subject" stroke="var(--text-muted)" fontSize={12} />
                  <YAxis domain={[0, 100]} stroke="var(--text-muted)" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="score" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-muted">No published results yet.</p>
          )}
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <h3 className="flex items-center gap-2 mb-0"><ClipboardList size={18} color="var(--royal-600)" /> Upcoming Assignments</h3>
            <Link to="/student/assignments" className="text-sm fw-600" style={{ color: 'var(--royal-600)' }}>Open All</Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {assignments.length === 0 && <p className="text-sm text-muted">No active assignments right now.</p>}
            {assignments.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-2" style={{ padding: '0.7rem', background: 'var(--bg-subtle)', borderRadius: 10 }}>
                <div>
                  <div className="fw-600 text-sm">{a.title}</div>
                  <div className="text-xs text-muted">{a.subject_code} · Due {formatDate(a.due_date)}</div>
                </div>
                <StatusBadge status={a.submission_status || 'pending'} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-2">
          <h3 className="flex items-center gap-2 mb-0"><Bell size={18} color="var(--royal-600)" /> Latest College Notices</h3>
          <Link to="/student/notices" className="text-sm fw-600" style={{ color: 'var(--royal-600)' }}>View All</Link>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          {notices.map((n) => (
            <div key={n.id} style={{ padding: '0.8rem 1rem', border: '1px solid var(--border-color)', borderRadius: 10 }}>
              <div className="flex items-center justify-between gap-2 mb-1">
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
