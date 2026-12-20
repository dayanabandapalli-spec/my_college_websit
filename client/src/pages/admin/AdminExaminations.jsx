import { useEffect, useState } from 'react';
import { Plus, CheckCircle2, Trash2 } from 'lucide-react';
import api, { formatDate, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';

export default function AdminExaminations() {
  const toast = useToast();
  const [exams, setExams] = useState([]);
  const [results, setResults] = useState([]);
  const [courses, setCourses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', exam_type: 'Midterm', course_id: '', subject_id: '', semester: 3, exam_date: '', room: '', max_marks: 100, passing_marks: 40 });

  const load = () => {
    api.get('/admin/examinations').then((r) => setExams(r.data));
    api.get('/admin/results').then((r) => setResults(r.data));
  };

  useEffect(() => {
    load();
    api.get('/admin/courses').then((r) => setCourses(r.data));
    api.get('/admin/subjects').then((r) => setSubjects(r.data));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/examinations', form);
      toast.success('Examination scheduled.');
      setOpen(false);
      load();
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  const publish = async (id) => {
    try {
      const { data } = await api.put(`/admin/examinations/${id}/publish`);
      toast.success(data.message);
      load();
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  return (
    <div>
      <div className="page-header">
        <div><h1>Examinations & Results</h1><p>Schedule exams, inspect faculty-entered marks, and publish final results.</p></div>
        <button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={16} /> Schedule Exam</button>
      </div>

      <h3 className="mb-2">Examination Schedule</h3>
      <div className="mb-3">
        <DataTable
          data={exams}
          searchKeys={['name', 'course_name', 'subject_code']}
          columns={[
            { key: 'name', label: 'Examination', sortable: true },
            { key: 'exam_type', label: 'Type' },
            { key: 'course_name', label: 'Course' },
            { key: 'subject_code', label: 'Subject', render: (r) => r.subject_code || 'All' },
            { key: 'exam_date', label: 'Date', render: (r) => formatDate(r.exam_date) },
            { key: 'results_count', label: 'Marks Rows' },
            { key: 'is_published', label: 'Status', render: (r) => <StatusBadge status={r.is_published ? 'published' : 'draft'} /> },
            { key: 'actions', label: 'Actions', render: (r) => (
              <div className="flex gap-1">
                {!r.is_published && <button className="btn btn-success btn-sm" onClick={() => publish(r.id)}><CheckCircle2 size={14} /> Publish</button>}
                <button className="btn btn-danger btn-sm btn-icon" onClick={async () => { if (window.confirm('Delete exam?')) { await api.delete(`/admin/examinations/${r.id}`); load(); } }}><Trash2 size={14} /></button>
              </div>
            )},
          ]}
        />
      </div>

      <h3 className="mb-2">All Student Results</h3>
      <DataTable
        data={results}
        searchKeys={['student_name', 'hall_ticket_no', 'exam_name', 'subject_code']}
        columns={[
          { key: 'hall_ticket_no', label: 'Hall Ticket' },
          { key: 'student_name', label: 'Student', sortable: true },
          { key: 'exam_name', label: 'Exam' },
          { key: 'subject_code', label: 'Subject' },
          { key: 'marks_obtained', label: 'Marks', render: (r) => `${r.marks_obtained} / ${r.max_marks}` },
          { key: 'grade', label: 'Grade', render: (r) => <span className="badge badge-info">{r.grade}</span> },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />

      <Modal open={open} title="Schedule Examination" onClose={() => setOpen(false)}>
        <form onSubmit={handleCreate}>
          <div className="form-group"><label className="form-label">Exam Name *</label><input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Type</label>
              <select className="form-control" value={form.exam_type} onChange={(e) => setForm({ ...form, exam_type: e.target.value })}>
                <option>Midterm</option><option>Final</option><option>Internal</option><option>Practical</option><option>Quiz</option>
              </select>
            </div>
            <div className="form-group"><label className="form-label">Date *</label><input type="date" className="form-control" required value={form.exam_date} onChange={(e) => setForm({ ...form, exam_date: e.target.value })} /></div>
          </div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Course *</label>
              <select className="form-control" required value={form.course_id} onChange={(e) => setForm({ ...form, course_id: e.target.value })}>
                <option value="">Select...</option>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label">Subject</label>
              <select className="form-control" value={form.subject_id} onChange={(e) => setForm({ ...form, subject_id: e.target.value })}>
                <option value="">Select...</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Max Marks</label><input type="number" className="form-control" value={form.max_marks} onChange={(e) => setForm({ ...form, max_marks: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Room</label><input className="form-control" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} /></div>
          </div>
          <div className="flex justify-between mt-2">
            <button type="button" className="btn btn-outline" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Schedule</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
