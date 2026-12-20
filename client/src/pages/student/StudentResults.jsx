import { useEffect, useState } from 'react';
import api, { formatDate } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';

export default function StudentResults() {
  const { user } = useAuth();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const id = user?.student_profile_id || user?.id;
    api.get(`/students/${id}/results`).then((r) => setResults(r.data)).finally(() => setLoading(false));
  }, [user]);

  const avg = results.length
    ? Math.round(results.reduce((s, r) => s + (Number(r.marks_obtained) / Number(r.max_marks || 100)) * 100, 0) / results.length)
    : 0;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Examination Results</h1>
          <p>Published grades and marks sheets · Average Score: <strong>{avg}%</strong></p>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'grid', placeItems: 'center', padding: '3rem' }}><div className="spinner" /></div>
      ) : (
        <DataTable
          data={results}
          searchKeys={['exam_name', 'subject_name', 'subject_code', 'grade']}
          searchPlaceholder="Search exams or subjects..."
          emptyMessage="No published examination results available yet."
          columns={[
            { key: 'exam_name', label: 'Examination', sortable: true },
            { key: 'subject_code', label: 'Code', sortable: true },
            { key: 'subject_name', label: 'Subject', sortable: true },
            { key: 'marks_obtained', label: 'Marks', sortable: true, render: (r) => `${r.marks_obtained} / ${r.max_marks}` },
            { key: 'grade', label: 'Grade', sortable: true, render: (r) => <span className="badge badge-info">{r.grade}</span> },
            { key: 'exam_date', label: 'Date', render: (r) => formatDate(r.exam_date) },
            { key: 'status', label: 'Result', render: (r) => <StatusBadge status={Number(r.marks_obtained) >= Number(r.passing_marks || 40) ? 'passed' : 'failed'} label={Number(r.marks_obtained) >= Number(r.passing_marks || 40) ? 'Pass' : 'Fail'} /> },
          ]}
        />
      )}
    </div>
  );
}
