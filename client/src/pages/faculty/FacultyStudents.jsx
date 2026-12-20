import { useEffect, useState } from 'react';
import api from '../../services/api';
import DataTable from '../../components/DataTable';
import Avatar from '../../components/Avatar';

export default function FacultyStudents() {
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [subjectId, setSubjectId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/faculty/me/dashboard').then((r) => setSubjects(r.data.subjects || []));
  }, []);

  useEffect(() => {
    setLoading(true);
    api.get('/faculty/me/students', { params: { subjectId: subjectId || undefined } })
      .then((r) => setStudents(r.data))
      .finally(() => setLoading(false));
  }, [subjectId]);

  return (
    <div>
      <div className="page-header"><div><h1>My Students</h1><p>Students enrolled in your assigned subjects.</p></div></div>
      {loading ? <div style={{ display: 'grid', placeItems: 'center', padding: '3rem' }}><div className="spinner" /></div> : (
        <DataTable
          data={students}
          searchKeys={['full_name', 'hall_ticket_no', 'email', 'subject_code']}
          searchPlaceholder="Search by name or hall ticket number..."
          toolbarExtra={
            <select className="form-control" style={{ maxWidth: 240 }} value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              <option value="">All Assigned Subjects</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
            </select>
          }
          columns={[
            { key: 'full_name', label: 'Student', sortable: true, render: (r) => <div className="flex items-center gap-2"><Avatar name={r.full_name} src={r.avatar_url} size={32} /><div><div className="fw-600">{r.full_name}</div><div className="text-xs text-muted">{r.email}</div></div></div> },
            { key: 'hall_ticket_no', label: 'Hall Ticket', sortable: true },
            { key: 'subject_code', label: 'Subject', sortable: true, render: (r) => <span className="badge badge-info">{r.subject_code}</span> },
            { key: 'course_name', label: 'Course' },
            { key: 'current_semester', label: 'Sem', render: (r) => `Sem ${r.current_semester} (${r.section})` },
            { key: 'phone', label: 'Phone', render: (r) => r.phone || '—' },
          ]}
        />
      )}
    </div>
  );
}
