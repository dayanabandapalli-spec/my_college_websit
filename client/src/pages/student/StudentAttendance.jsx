import { useEffect, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import api, { formatDate } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';

export default function StudentAttendance() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const id = user?.student_profile_id || user?.id;
    api.get(`/students/${id}/attendance`).then((r) => setData(r.data)).finally(() => setLoading(false));
  }, [user]);

  if (loading) return <div style={{ display: 'grid', placeItems: 'center', padding: '4rem' }}><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My Attendance</h1>
          <p>Overall Attendance: <strong>{data?.overallPercentage ?? 0}%</strong> ({data?.overallAttended ?? 0} of {data?.overallTotal ?? 0} sessions)</p>
        </div>
      </div>

      <div className="grid-2 mb-3">
        <div className="card">
          <h3 className="mb-2">Subject-Wise Percentage</h3>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={data?.subjects || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="code" stroke="var(--text-muted)" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="var(--text-muted)" fontSize={12} />
                <Tooltip />
                <Bar dataKey="percentage" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 className="mb-2">Subject Summary</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            {(data?.subjects || []).map((s) => (
              <div key={s.subject_id}>
                <div className="flex justify-between text-sm fw-600 mb-1">
                  <span>{s.code} — {s.subject_name}</span>
                  <span style={{ color: s.percentage >= 75 ? '#059669' : '#dc2626' }}>{s.percentage}%</span>
                </div>
                <div style={{ height: 8, background: 'var(--bg-subtle)', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ width: `${s.percentage}%`, height: '100%', background: s.percentage >= 75 ? '#10b981' : '#ef4444' }} />
                </div>
                <div className="text-xs text-muted mt-1">{s.attended_classes}/{s.total_classes} attended · {s.absent_classes} absent · {s.late_classes} late</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <DataTable
        data={data?.records || []}
        searchKeys={['subject_code', 'subject_name', 'status']}
        searchPlaceholder="Filter attendance history..."
        columns={[
          { key: 'attendance_date', label: 'Date', sortable: true, render: (r) => formatDate(r.attendance_date) },
          { key: 'subject_code', label: 'Code', sortable: true },
          { key: 'subject_name', label: 'Subject', sortable: true },
          { key: 'status', label: 'Status', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
          { key: 'remarks', label: 'Remarks', render: (r) => r.remarks || '—' },
        ]}
      />
    </div>
  );
}
