import { useEffect, useState } from 'react';
import { Plus, Eye } from 'lucide-react';
import api, { formatDateTime, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';

export default function FacultyAssignments() {
  const toast = useToast();
  const [assignments, setAssignments] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [subModal, setSubModal] = useState(null);
  const [form, setForm] = useState({ subject_id: '', title: '', description: '', due_date: '', max_score: 100 });
  const [gradeInputs, setGradeInputs] = useState({});

  const load = () => {
    api.get('/faculty/me/assignments').then((r) => setAssignments(r.data));
  };

  useEffect(() => {
    load();
    api.get('/faculty/me/dashboard').then((r) => {
      const list = r.data.subjects || [];
      setSubjects(list);
      if (list.length > 0) setForm((f) => ({ ...f, subject_id: String(list[0].id) }));
    });
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/faculty/assignments', form);
      toast.success(data.message);
      setCreateOpen(false);
      setForm({ subject_id: subjects[0]?.id ? String(subjects[0].id) : '', title: '', description: '', due_date: '', max_score: 100 });
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const openSubmissions = async (assignmentId) => {
    try {
      const { data } = await api.get(`/faculty/me/assignments/${assignmentId}/submissions`);
      setSubModal(data);
      const initial = {};
      data.submissions.forEach((s) => { initial[s.id] = { score: s.score ?? '', feedback: s.feedback ?? '' }; });
      setGradeInputs(initial);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const saveGrade = async (submissionId) => {
    try {
      const g = gradeInputs[submissionId];
      await api.put(`/faculty/me/submissions/${submissionId}/grade`, g);
      toast.success('Submission graded!');
      openSubmissions(subModal.assignment.id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div><h1>Assignment Management</h1><p>Create coursework assignments and grade student submissions.</p></div>
        <button className="btn btn-primary" onClick={() => setCreateOpen(true)}><Plus size={16} /> New Assignment</button>
      </div>

      <div className="grid-2">
        {assignments.map((a) => (
          <div key={a.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            <div className="flex items-center justify-between">
              <span className="badge badge-info">{a.subject_code}</span>
              <StatusBadge status={a.status} />
            </div>
            <h3 style={{ margin: 0, fontSize: '1.12rem' }}>{a.title}</h3>
            <p className="text-sm mb-0" style={{ flex: 1 }}>{a.description}</p>
            <div className="text-xs text-muted">Due: {formatDateTime(a.due_date)} · Submissions: <strong>{a.submission_count} / {a.total_students}</strong></div>
            <button className="btn btn-outline btn-sm mt-1" onClick={() => openSubmissions(a.id)}>
              <Eye size={14} /> View & Grade Submissions
            </button>
          </div>
        ))}
      </div>

      <Modal open={createOpen} title="Create Assignment" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate}>
          <div className="form-group">
            <label className="form-label">Subject *</label>
            <select className="form-control" required value={form.subject_id} onChange={(e) => setForm({ ...form, subject_id: e.target.value })}>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
            </select>
          </div>
          <div className="form-group"><label className="form-label">Title *</label><input className="form-control" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Instructions *</label><textarea className="form-control" rows={3} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Deadline *</label><input type="datetime-local" className="form-control" required value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Max Score</label><input type="number" className="form-control" value={form.max_score} onChange={(e) => setForm({ ...form, max_score: e.target.value })} /></div>
          </div>
          <div className="flex justify-between mt-2">
            <button type="button" className="btn btn-outline" onClick={() => setCreateOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Publish Assignment</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(subModal)} title={`Submissions: ${subModal?.assignment?.title || ''}`} onClose={() => setSubModal(null)} maxWidth={720}>
        {subModal?.submissions?.length === 0 ? (
          <p className="text-sm text-muted">No student submissions received yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {subModal?.submissions?.map((sub) => (
              <div key={sub.id} style={{ padding: '0.9rem', border: '1px solid var(--border-color)', borderRadius: 10 }}>
                <div className="flex justify-between items-center mb-1">
                  <strong>{sub.full_name} ({sub.hall_ticket_no})</strong>
                  <StatusBadge status={sub.status} />
                </div>
                <p className="text-sm mb-1">{sub.content || 'File attached.'}</p>
                {sub.file_url && <a href={sub.file_url} target="_blank" rel="noreferrer" className="text-xs fw-600" style={{ color: 'var(--royal-600)' }}>Download Attachment</a>}
                <div className="form-grid mt-2">
                  <input type="number" className="form-control" placeholder={`Score / ${subModal.assignment.max_score}`} value={gradeInputs[sub.id]?.score ?? ''} onChange={(e) => setGradeInputs((p) => ({ ...p, [sub.id]: { ...p[sub.id], score: e.target.value } }))} />
                  <input className="form-control" placeholder="Feedback comment" value={gradeInputs[sub.id]?.feedback ?? ''} onChange={(e) => setGradeInputs((p) => ({ ...p, [sub.id]: { ...p[sub.id], feedback: e.target.value } }))} />
                </div>
                <button className="btn btn-success btn-sm mt-1" onClick={() => saveGrade(sub.id)}>Save Grade</button>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
