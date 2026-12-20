import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';

export default function FacultyResults() {
  const toast = useToast();
  const [exams, setExams] = useState([]);
  const [examId, setExamId] = useState('');
  const [examInfo, setExamInfo] = useState(null);
  const [students, setStudents] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/faculty/me/exams').then((r) => {
      setExams(r.data);
      if (r.data.length > 0) setExamId(String(r.data[0].id));
    });
  }, []);

  useEffect(() => {
    if (!examId) return;
    api.get(`/faculty/me/exams/${examId}/marks`).then((r) => {
      setExamInfo(r.data.exam);
      setStudents(r.data.students.map((s) => ({ ...s, marks_obtained: s.marks_obtained ?? '' })));
    });
  }, [examId]);

  const handleSave = async () => {
    if (!examInfo) return;
    setSaving(true);
    try {
      const payload = students
        .filter((s) => s.marks_obtained !== '')
        .map((s) => ({ student_id: s.student_id, marks_obtained: Number(s.marks_obtained), remarks: s.remarks }));
      const { data } = await api.post('/faculty/results', {
        examination_id: examInfo.id,
        subject_id: examInfo.subject_id,
        marks: payload,
      });
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div><h1>Marks & Results</h1><p>Enter or update examination marks before results are published by Admin.</p></div>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving || !examInfo || examInfo.is_published}>
          <Save size={16} /> {saving ? 'Saving...' : 'Save Marks'}
        </button>
      </div>

      <div className="card mb-3 flex items-center justify-between flex-wrap gap-2">
        <select className="form-control" style={{ maxWidth: 460 }} value={examId} onChange={(e) => setExamId(e.target.value)}>
          {exams.map((e) => (
            <option key={e.id} value={e.id}>{e.name} — {e.subject_code} ({e.subject_name})</option>
          ))}
        </select>
        {examInfo && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted">Max Marks: <strong>{examInfo.max_marks}</strong></span>
            <StatusBadge status={examInfo.is_published ? 'published' : 'draft'} label={examInfo.is_published ? 'Published (Locked)' : 'Editable Draft'} />
          </div>
        )}
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Hall Ticket</th><th>Student</th><th>Marks Obtained</th><th>Grade</th><th>Status</th></tr></thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.student_id}>
                  <td className="fw-600">{s.hall_ticket_no}</td>
                  <td>{s.full_name}</td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      max={examInfo?.max_marks || 100}
                      disabled={examInfo?.is_published}
                      className="form-control"
                      style={{ maxWidth: 120, padding: '0.38rem 0.6rem' }}
                      value={s.marks_obtained}
                      onChange={(e) => setStudents((p) => p.map((x) => (x.student_id === s.student_id ? { ...x, marks_obtained: e.target.value } : x)))}
                    />
                  </td>
                  <td>{s.grade ? <span className="badge badge-info">{s.grade}</span> : '—'}</td>
                  <td><StatusBadge status={s.status || 'draft'} /></td>
                </tr>
              ))}
              {students.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2rem' }}>Select an examination with enrolled students.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
