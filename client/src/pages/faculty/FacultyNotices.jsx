import { useEffect, useState } from 'react';
import { Plus, Calendar } from 'lucide-react';
import api, { formatDate, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';

export default function FacultyNotices() {
  const toast = useToast();
  const [notices, setNotices] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', category: 'Academic', target_audience: 'students' });

  const load = () => api.get('/faculty/me/notices').then((r) => setNotices(r.data));
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/faculty/me/notices', form);
      toast.success('Academic notice posted!');
      setOpen(false);
      setForm({ title: '', content: '', category: 'Academic', target_audience: 'students' });
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div><h1>Academic Notices</h1><p>View faculty circulars or post announcements to students.</p></div>
        <button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={16} /> Post Notice</button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        {notices.map((n) => (
          <div key={n.id} className="card">
            <div className="flex justify-between items-center mb-1">
              <div className="flex gap-2"><StatusBadge status="enrolled" label={n.category} /><span className="badge badge-neutral">Audience: {n.target_audience}</span></div>
              <span className="text-xs text-muted flex items-center gap-1"><Calendar size={13} /> {formatDate(n.created_at)}</span>
            </div>
            <h3 style={{ fontSize: '1.1rem' }}>{n.title}</h3>
            <p className="text-sm mb-0">{n.content}</p>
          </div>
        ))}
      </div>

      <Modal open={open} title="Post Academic Notice" onClose={() => setOpen(false)}>
        <form onSubmit={handleSubmit}>
          <div className="form-group"><label className="form-label">Title *</label><input className="form-control" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Category</label>
              <select className="form-control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option>Academic</option><option>Examination</option><option>Event</option><option>General</option>
              </select>
            </div>
            <div className="form-group"><label className="form-label">Audience</label>
              <select className="form-control" value={form.target_audience} onChange={(e) => setForm({ ...form, target_audience: e.target.value })}>
                <option value="students">Students</option><option value="all">Everyone</option>
              </select>
            </div>
          </div>
          <div className="form-group"><label className="form-label">Content *</label><textarea className="form-control" rows={4} required value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></div>
          <div className="flex justify-between mt-2">
            <button type="button" className="btn btn-outline" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Publish</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
