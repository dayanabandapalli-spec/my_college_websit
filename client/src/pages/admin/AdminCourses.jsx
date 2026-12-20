import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import api, { formatCurrency, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';

const EMPTY = { department_id: '', code: '', name: '', degree_level: 'Undergraduate', duration_years: 4, total_semesters: 8, intake_capacity: 60, annual_fee: 10000, description: '' };

export default function AdminCourses() {
  const toast = useToast();
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = () => api.get('/admin/courses').then((r) => setCourses(r.data));
  useEffect(() => { load(); api.get('/admin/departments').then((r) => setDepartments(r.data)); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) { await api.put(`/admin/courses/${editing.id}`, form); toast.success('Course updated.'); }
      else { await api.post('/admin/courses', form); toast.success('Course created.'); }
      setOpen(false); load();
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  return (
    <div>
      <div className="page-header">
        <div><h1>Course Management</h1><p>Configure degree programs, durations, intake, and annual fees.</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ ...EMPTY, department_id: departments[0]?.id || '' }); setOpen(true); }}><Plus size={16} /> Add Course</button>
      </div>
      <DataTable
        data={courses}
        searchKeys={['code', 'name', 'department_name']}
        columns={[
          { key: 'code', label: 'Code', sortable: true, render: (r) => <span className="badge badge-info">{r.code}</span> },
          { key: 'name', label: 'Course Name', sortable: true },
          { key: 'department_name', label: 'Department' },
          { key: 'degree_level', label: 'Level' },
          { key: 'duration_years', label: 'Duration', render: (r) => `${r.duration_years} yrs` },
          { key: 'annual_fee', label: 'Annual Fee', render: (r) => formatCurrency(r.annual_fee) },
          { key: 'actions', label: 'Actions', render: (r) => (
            <div className="flex gap-1">
              <button className="btn btn-outline btn-sm btn-icon" onClick={() => { setEditing(r); setForm(r); setOpen(true); }}><Pencil size={14} /></button>
              <button className="btn btn-danger btn-sm btn-icon" onClick={async () => { if (window.confirm(`Delete ${r.name}?`)) { await api.delete(`/admin/courses/${r.id}`); load(); } }}><Trash2 size={14} /></button>
            </div>
          )},
        ]}
      />
      <Modal open={open} title={editing ? 'Edit Course' : 'Add Course'} onClose={() => setOpen(false)}>
        <form onSubmit={handleSave}>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Department *</label>
              <select className="form-control" required value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })}>
                <option value="">Select...</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label">Code *</label><input className="form-control" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></div>
          </div>
          <div className="form-group"><label className="form-label">Course Name *</label><input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Duration (Years) *</label><input type="number" min="1" max="8" className="form-control" required value={form.duration_years} onChange={(e) => setForm({ ...form, duration_years: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Annual Fee ($)</label><input type="number" className="form-control" value={form.annual_fee} onChange={(e) => setForm({ ...form, annual_fee: e.target.value })} /></div>
          </div>
          <div className="form-group"><label className="form-label">Description</label><textarea className="form-control" rows={2} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div className="flex justify-between mt-2">
            <button type="button" className="btn btn-outline" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
