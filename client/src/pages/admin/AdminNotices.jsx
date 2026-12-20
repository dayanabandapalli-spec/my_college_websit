import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import api, { formatDate, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';

const EMPTY = { title: '', content: '', category: 'General', target_audience: 'all', is_published: true, is_pinned: false };

export default function AdminNotices() {
  const toast = useToast();
  const [notices, setNotices] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = () => api.get('/admin/notices').then((r) => setNotices(r.data));
  useEffect(() => { load(); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) { await api.put(`/admin/notices/${editing.id}`, form); toast.success('Notice updated.'); }
      else { await api.post('/admin/notices', form); toast.success('Notice published.'); }
      setOpen(false); load();
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  return (
    <div>
      <div className="page-header">
        <div><h1>Notice Management</h1><p>Publish notices targeted to students, faculty, or the entire campus.</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm(EMPTY); setOpen(true); }}><Plus size={16} /> Create Notice</button>
      </div>
      <DataTable
        data={notices}
        searchKeys={['title', 'category', 'target_audience']}
        columns={[
          { key: 'title', label: 'Title', sortable: true },
          { key: 'category', label: 'Category', render: (r) => <StatusBadge status="enrolled" label={r.category} /> },
          { key: 'target_audience', label: 'Audience' },
          { key: 'created_at', label: 'Date', render: (r) => formatDate(r.created_at) },
          { key: 'is_published', label: 'Status', render: (r) => <StatusBadge status={r.is_published ? 'published' : 'draft'} /> },
          { key: 'actions', label: 'Actions', render: (r) => (
            <div className="flex gap-1">
              <button className="btn btn-outline btn-sm btn-icon" onClick={() => { setEditing(r); setForm(r); setOpen(true); }}><Pencil size={14} /></button>
              <button className="btn btn-danger btn-sm btn-icon" onClick={async () => { if (window.confirm('Delete notice?')) { await api.delete(`/admin/notices/${r.id}`); load(); } }}><Trash2 size={14} /></button>
            </div>
          )},
        ]}
      />
      <Modal open={open} title={editing ? 'Edit Notice' : 'Create Notice'} onClose={() => setOpen(false)}>
        <form onSubmit={handleSave}>
          <div className="form-group"><label className="form-label">Title *</label><input className="form-control" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Category</label><select className="form-control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['General','Academic','Examination','Event','Holiday','Placement','Urgent'].map((c) => <option key={c}>{c}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Audience</label><select className="form-control" value={form.target_audience} onChange={(e) => setForm({ ...form, target_audience: e.target.value })}><option value="all">Everyone</option><option value="students">Students Only</option><option value="faculty">Faculty Only</option></select></div>
          </div>
          <div className="form-group"><label className="form-label">Content *</label><textarea className="form-control" rows={4} required value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></div>
          <div className="flex gap-3 mb-2">
            <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={Boolean(form.is_published)} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} /> Published</label>
            <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={Boolean(form.is_pinned)} onChange={(e) => setForm({ ...form, is_pinned: e.target.checked })} /> Pin to top</label>
          </div>
          <div className="flex justify-between mt-2">
            <button type="button" className="btn btn-outline" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Notice</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
