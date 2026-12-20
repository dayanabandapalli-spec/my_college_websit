import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function FacultyAttendance() {
  const toast = useToast();
  const [subjects, setSubjects] = useState([]);
  const [subjectId, setSubjectId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [rows, setRows] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/faculty/me/dashboard').then((r) => {
      const list = r.data.subjects || [];
      setSubjects(list);
      if (list.length > 0) setSubjectId(String(list[0].id));
    });
  }, []);

  useEffect(() => {
    if (!subjectId || !date) return;
    api.get('/faculty/me/attendance', { params: { subjectId, date } })
      .then((r) => setRows(r.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [subjectId, date]);

  const setStatus = (studentId, status) => {
    setRows((prev) => prev.map((r) => (r.student_id === studentId ? { ...r, status } : r)));
  };

  const handleSave = async () => {
    if (!subjectId || rows.length === 0) return;
    setSaving(true);
    try {
      const { data } = await api.post('/faculty/attendance', {
        subject_id: Number(subjectId),
        attendance_date: date,
        records: rows.map((r) => ({ student_id: r.student_id, status: r.status, remarks: r.remarks })),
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
        <div><h1>Attendance Management</h1><p>Mark or update daily attendance for your assigned classes.</p></div>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving || rows.length === 0}>
          <Save size={16} /> {saving ? 'Saving...' : 'Save Attendance'}
        </button>
      </div>

      <div className="card mb-3 flex flex-wrap gap-3 items-center">
        <div className="form-group mb-0" style={{ flex: '1 1 260px' }}>
          <label className="form-label">Subject</label>
          <select className="form-control" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
          </select>
        </div>
        <div className="form-group mb-0" style={{ flex: '0 1 200px' }}>
          <label className="form-label">Date</label>
          <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="flex gap-2" style={{ marginTop: '1.35rem' }}>
          <button className="btn btn-outline btn-sm" onClick={() => setRows((p) => p.map((r) => ({ ...r, status: 'present' })))}>Mark All Present</button>
          <button className="btn btn-outline btn-sm" onClick={() => setRows((p) => p.map((r) => ({ ...r, status: 'absent' })))}>Mark All Absent</button>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Hall Ticket</th><th>Student Name</th><th>Status</th><th>Remarks</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.student_id}>
                  <td className="fw-600">{r.hall_ticket_no}</td>
                  <td>{r.full_name}</td>
                  <td>
                    <div className="flex gap-1 flex-wrap">
                      {['present', 'absent', 'late', 'excused'].map((st) => (
                        <button
                          key={st}
                          type="button"
                          className={`btn btn-sm ${r.status === st ? (st === 'absent' ? 'btn-danger' : st === 'late' ? 'btn-navy' : 'btn-success') : 'btn-outline'}`}
                          style={{ textTransform: 'capitalize', padding: '0.28rem 0.65rem' }}
                          onClick={() => setStatus(r.student_id, st)}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </td>
                  <td>
                    <input
                      className="form-control"
                      style={{ padding: '0.35rem 0.6rem', fontSize: '0.84rem' }}
                      placeholder="Optional note"
                      value={r.remarks || ''}
                      onChange={(e) => setRows((p) => p.map((x) => (x.student_id === r.student_id ? { ...x, remarks: e.target.value } : x)))}
                    />
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', padding: '2rem' }}>No students enrolled in this subject.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
