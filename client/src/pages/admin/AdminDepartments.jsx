import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';

const EMPTY = { code: '', name: '', head_name: '', building: '', email: '', phone: '', established_year: '', description: '' };

export default function AdminDepartments() {
  const toast = useToast();
  const [departments, setDepartments] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = () => api.get('/admin/departments').then((r) => setDepartments(r.data));
  useEffect(() => { load(); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) { await api.put(`/admin/departments/${editing.id}`, form); toast.success('Department updated.'); }
      else { await api.post('/admin/departments', form); toast.success('Department created.'); }
      setOpen(false); load();
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete department ${row.name}?`)) return;
    try { await api.delete(`/admin/departments/${row.id}`); toast.success('Department deleted.'); load(); }
    catch (err) { toast.error(getErrorMessage(err)); }
  };

  return (
    <div>
      <div className="page-header">
        <div><h1>Department Management</h1><p>Manage academic departments and leadership.</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm(EMPTY); setOpen(true); }}><Plus size={16} /> Add Department</button>
      </div>
      <DataTable
        data={departments}
        searchKeys={['code', 'name', 'head_name']}
        columns={[
          { key: 'code', label: 'Code', sortable: true, render: (r) => <span className="badge badge-info">{r.code}</span> },
          { key: 'name', label: 'Department', sortable: true },
          { key: 'head_name', label: 'HOD' },
          { key: 'course_count', label: 'Courses' },
          { key: 'faculty_count', label: 'Faculty' },
          { key: 'student_count', label: 'Students' },
          { key: 'actions', label: 'Actions', render: (r) => (
            <div className="flex gap-1">
              <button className="btn btn-outline btn-sm btn-icon" onClick={() => { setEditing(r); setForm(r); setOpen(true); }}><Pencil size={14} /></button>
              <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(r)}><Trash2 size={14} /></button>
            </div>
          )},
        ]}
      />
      <Modal open={open} title={editing ? 'Edit Department' : 'Add Department'} onClose={() => setOpen(false)}>
        <form onSubmit={handleSave}>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Code *</label><input className="form-control" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Name *</label><input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          </div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Head of Dept</label><input className="form-control" value={form.head_name || ''} onChange={(e) => setForm({ ...form, head_name: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Building</label><input className="form-control" value={form.building || ''} onChange={(e) => setForm({ ...form, building: e.target.value })} /></div>
          </div>
          <div className="form-group"><label className="form-label">Description</label><textarea className="form-control" rows={3} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div className="flex justify-between mt-2">
            <button type="button" className="btn btn-outline" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
