import { useEffect, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import api, { formatCurrency, formatDate } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';

export default function AdminReports() {
  const toast = useToast();
  const [data, setData] = useState(null);

  const load = () => api.get('/admin/reports').then((r) => setData(r.data));
  useEffect(() => { load(); }, []);

  if (!data) return <div style={{ display: 'grid', placeItems: 'center', padding: '4rem' }}><div className="spinner" /></div>;

  const updateAppStatus = async (id, status) => {
    await api.put(`/admin/applications/${id}/status`, { status });
    toast.success('Application status updated.');
    load();
  };

  return (
    <div>
      <div className="page-header"><div><h1>Reports & Analytics</h1><p>Department fee collection, attendance rates, admissions pipeline, and contact inquiries.</p></div></div>

      <div className="grid-2 mb-3">
        <div className="card">
          <h3 className="mb-2">Fee Expected vs Collected by Department</h3>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={data.feeByDepartment}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="department" stroke="var(--text-muted)" fontSize={11} />
                <YAxis stroke="var(--text-muted)" fontSize={11} />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Legend />
                <Bar dataKey="expected" name="Expected" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="collected" name="Collected" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <h3 className="mb-2">Attendance Rate by Department (%)</h3>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={data.attendanceByDepartment}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="department" stroke="var(--text-muted)" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="var(--text-muted)" fontSize={11} />
                <Tooltip />
                <Bar dataKey="attendance_pct" name="Attendance %" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <h3 className="mb-2">Admission Applications</h3>
      <div className="mb-3">
        <DataTable
          data={data.applications}
          searchKeys={['full_name', 'email', 'course_name']}
          emptyMessage="No admission applications submitted yet."
          columns={[
            { key: 'full_name', label: 'Applicant', sortable: true },
            { key: 'email', label: 'Email' },
            { key: 'course_name', label: 'Program' },
            { key: 'percentage', label: 'Score', render: (r) => r.percentage ? `${r.percentage}%` : '—' },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            { key: 'update', label: 'Review', render: (r) => (
              <select className="form-control" style={{ padding: '0.3rem', fontSize: '0.8rem', width: 140 }} value={r.status} onChange={(e) => updateAppStatus(r.id, e.target.value)}>
                {['submitted','under_review','accepted','waitlisted','rejected'].map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            )},
          ]}
        />
      </div>

      <h3 className="mb-2">Contact Form Inquiries</h3>
      <DataTable
        data={data.inquiries}
        searchKeys={['full_name', 'email', 'subject']}
        emptyMessage="No contact inquiries yet."
        columns={[
          { key: 'created_at', label: 'Date', render: (r) => formatDate(r.created_at) },
          { key: 'full_name', label: 'Name' },
          { key: 'email', label: 'Email' },
          { key: 'subject', label: 'Subject' },
          { key: 'message', label: 'Message' },
        ]}
      />
    </div>
  );
}
