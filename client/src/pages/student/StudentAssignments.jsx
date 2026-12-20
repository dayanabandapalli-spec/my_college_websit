import { useEffect, useState } from 'react';
import { Upload, Calendar } from 'lucide-react';
import api, { formatDateTime, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';

export default function StudentAssignments() {
  const toast = useToast();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [content, setContent] = useState('');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    setLoading(true);
    api.get('/students/me/assignments').then((r) => setAssignments(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('content', content);
      if (file) fd.append('file', file);
      const { data } = await api.post(`/students/me/assignments/${selected.id}/submit`, fd);
      toast.success(data.message);
      setSelected(null);
      setContent('');
      setFile(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Assignments</h1>
          <p>Track deadlines, upload submissions, and check faculty feedback.</p>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'grid', placeItems: 'center', padding: '3rem' }}><div className="spinner" /></div>
      ) : (
        <div className="grid-2">
          {assignments.map((a) => (
            <div key={a.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <div className="flex items-center justify-between gap-2">
                <span className="badge badge-info">{a.subject_code}</span>
                <StatusBadge status={a.submission_status || 'pending'} />
              </div>
              <h3 style={{ fontSize: '1.12rem', margin: 0 }}>{a.title}</h3>
              <p className="text-sm mb-0" style={{ flex: 1 }}>{a.description}</p>
              <div className="text-xs text-muted flex flex-wrap gap-3">
                <span className="flex items-center gap-1"><Calendar size={13} /> Due: {formatDateTime(a.due_date)}</span>
                <span>Max Score: {a.max_score}</span>
              </div>
              {a.submission_status === 'graded' && (
                <div style={{ background: 'var(--success-bg)', color: 'var(--success-text)', padding: '0.65rem 0.85rem', borderRadius: 8, fontSize: '0.84rem' }}>
                  <strong>Score: {a.score} / {a.max_score}</strong>
                  {a.feedback && <div>Feedback: {a.feedback}</div>}
                </div>
              )}
              <button
                className="btn btn-primary btn-sm mt-1"
                onClick={() => { setSelected(a); setContent(a.submission_content || ''); setFile(null); }}
              >
                <Upload size={14} /> {a.submission_id ? 'Update Submission' : 'Submit Assignment'}
              </button>
            </div>
          ))}
          {assignments.length === 0 && <div className="card">No assignments posted yet.</div>}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        title={`Submit: ${selected?.title || ''}`}
        onClose={() => setSelected(null)}
      >
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Submission Notes / Answer</label>
            <textarea className="form-control" rows={4} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Summarize your work or paste repository/doc links..." />
          </div>
          <div className="form-group">
            <label className="form-label">Attach File (Optional — PDF, DOC, DOCX, TXT, Image)</label>
            <input type="file" className="form-control" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </div>
          <div className="flex justify-between gap-2 mt-2">
            <button type="button" className="btn btn-outline" onClick={() => setSelected(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit Work'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
