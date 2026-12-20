import { useEffect, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import api from '../../services/api';
import DataTable from '../../components/DataTable';

export default function FacultyReports() {
  const [reports, setReports] = useState([]);
  useEffect(() => { api.get('/faculty/me/reports').then((r) => setReports(r.data)); }, []);

  return (
    <div>
      <div className="page-header"><div><h1>Student & Class Reports</h1><p>Attendance rates and average academic performance per assigned subject.</p></div></div>

      <div className="card mb-3">
        <h3 className="mb-2">Attendance vs. Average Exam Score (%)</h3>
        <div style={{ width: '100%', height: 280 }}>
          <ResponsiveContainer>
            <BarChart data={reports}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="code" stroke="var(--text-muted)" />
              <YAxis domain={[0, 100]} stroke="var(--text-muted)" />
              <Tooltip />
              <Legend />
              <Bar dataKey="attendance_pct" name="Attendance %" fill="#10b981" radius={[6, 6, 0, 0]} />
              <Bar dataKey="avg_score_pct" name="Avg Exam %" fill="#2563eb" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <DataTable
        data={reports}
        columns={[
          { key: 'code', label: 'Code', sortable: true },
          { key: 'name', label: 'Subject', sortable: true },
          { key: 'course_name', label: 'Course' },
          { key: 'student_count', label: 'Students', sortable: true },
          { key: 'attendance_pct', label: 'Attendance', render: (r) => `${r.attendance_pct}%` },
          { key: 'avg_score_pct', label: 'Avg Score', render: (r) => `${r.avg_score_pct}%` },
          { key: 'assignments_count', label: 'Assignments' },
        ]}
      />
    </div>
  );
}
