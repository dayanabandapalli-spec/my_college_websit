import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import Avatar from '../../components/Avatar';

const EMPTY = { full_name: '', email: '', password: '', phone: '', department_id: '', designation: 'Assistant Professor', qualification: '', specialization: '', experience_years: 0, office_room: '', reset_password: '' };

export default function AdminFaculty() {
  const toast = useToast();
  const [faculty, setFaculty] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = () => api.get('/admin/faculty').then((r) => setFaculty(r.data));
  useEffect(() => {
    load();
    api.get('/admin/departments').then((r) => setDepartments(r.data));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) { await api.put(`/admin/faculty/${editing.id}`, form); toast.success('Faculty updated.'); }
      else { await api.post('/admin/faculty', form); toast.success('Faculty member added.'); }
      setOpen(false); load();
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete faculty member ${row.full_name}?`)) return;
    try { await api.delete(`/admin/faculty/${row.id}`); toast.success('Faculty deleted.'); load(); }
    catch (err) { toast.error(getErrorMessage(err)); }
  };

  return (
    <div>
      <div className="page-header">
        <div><h1>Faculty Management</h1><p>Provision faculty accounts, manage profiles, and track assigned load.</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm(EMPTY); setOpen(true); }}><Plus size={16} /> Add Faculty</button>
      </div>

      <DataTable
        data={faculty}
        searchKeys={['full_name', 'email', 'employee_code', 'department_name', 'designation']}
        columns={[
          { key: 'full_name', label: 'Faculty', sortable: true, render: (r) => <div className="flex items-center gap-2"><Avatar name={r.full_name} src={r.avatar_url} size={32} /><div><div className="fw-600">{r.full_name}</div><div className="text-xs text-muted">{r.email}</div></div></div> },
          { key: 'employee_code', label: 'ID' },
          { key: 'department_name', label: 'Department', sortable: true },
          { key: 'designation', label: 'Designation' },
          { key: 'assigned_subjects_count', label: 'Subjects', render: (r) => <span className="badge badge-info">{r.assigned_subjects_count}</span> },
          { key: 'actions', label: 'Actions', render: (r) => (
            <div className="flex gap-1">
              <button className="btn btn-outline btn-sm btn-icon" onClick={() => { setEditing(r); setForm({ ...r, department_id: r.department_id || '', reset_password: '' }); setOpen(true); }}><Pencil size={14} /></button>
              <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(r)}><Trash2 size={14} /></button>
            </div>
          )},
        ]}
      />

      <Modal open={open} title={editing ? 'Edit Faculty' : 'Add Faculty Member'} onClose={() => setOpen(false)}>
        <form onSubmit={handleSave}>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Full Name *</label><input className="form-control" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Email *</label><input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          </div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Department</label>
              <select className="form-control" value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })}>
                <option value="">Select...</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label">Designation</label><input className="form-control" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} /></div>
          </div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Qualification</label><input className="form-control" value={form.qualification || ''} onChange={(e) => setForm({ ...form, qualification: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Experience (Years)</label><input type="number" className="form-control" value={form.experience_years || 0} onChange={(e) => setForm({ ...form, experience_years: e.target.value })} /></div>
          </div>
          <div className="form-group"><label className="form-label">Specialization</label><input className="form-control" value={form.specialization || ''} onChange={(e) => setForm({ ...form, specialization: e.target.value })} /></div>
          {!editing ? (
            <div className="form-group"><label className="form-label">Initial Password</label><input type="password" className="form-control" placeholder="Default: College@2026" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          ) : (
            <div className="form-group"><label className="form-label">Reset Password (Optional)</label><input type="password" className="form-control" value={form.reset_password} onChange={(e) => setForm({ ...form, reset_password: e.target.value })} /></div>
          )}
          <div className="flex justify-between mt-2">
            <button type="button" className="btn btn-outline" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">{editing ? 'Update Faculty' : 'Create Faculty'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
