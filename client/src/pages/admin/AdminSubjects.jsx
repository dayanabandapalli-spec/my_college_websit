import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';

const EMPTY = { course_id: '', department_id: '', faculty_id: '', code: '', name: '', semester: 1, section: 'A', credits: 3, subject_type: 'Core' };

export default function AdminSubjects() {
  const toast = useToast();
  const [subjects, setSubjects] = useState([]);
  const [courses, setCourses] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = () => api.get('/admin/subjects').then((r) => setSubjects(r.data));
  useEffect(() => {
    load();
    api.get('/admin/courses').then((r) => setCourses(r.data));
    api.get('/admin/faculty').then((r) => setFaculty(r.data));
    api.get('/admin/departments').then((r) => setDepartments(r.data));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) { await api.put(`/admin/subjects/${editing.id}`, form); toast.success('Subject updated.'); }
      else { await api.post('/admin/subjects', form); toast.success('Subject created.'); }
      setOpen(false); load();
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  return (
    <div>
      <div className="page-header">
        <div><h1>Subject Management</h1><p>Create subjects and assign them to courses and faculty members.</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ ...EMPTY, course_id: courses[0]?.id || '' }); setOpen(true); }}><Plus size={16} /> Add Subject</button>
      </div>
      <DataTable
        data={subjects}
        searchKeys={['code', 'name', 'course_name', 'faculty_name']}
        columns={[
          { key: 'code', label: 'Code', sortable: true, render: (r) => <span className="badge badge-info">{r.code}</span> },
          { key: 'name', label: 'Subject', sortable: true },
          { key: 'course_name', label: 'Course' },
          { key: 'faculty_name', label: 'Assigned Faculty', render: (r) => r.faculty_name || 'Unassigned' },
          { key: 'semester', label: 'Sem', render: (r) => `Sem ${r.semester} (${r.section})` },
          { key: 'credits', label: 'Credits' },
          { key: 'actions', label: 'Actions', render: (r) => (
            <div className="flex gap-1">
              <button className="btn btn-outline btn-sm btn-icon" onClick={() => { setEditing(r); setForm({ ...r, faculty_id: r.faculty_id || '', department_id: r.department_id || '' }); setOpen(true); }}><Pencil size={14} /></button>
              <button className="btn btn-danger btn-sm btn-icon" onClick={async () => { if (window.confirm(`Delete ${r.code}?`)) { await api.delete(`/admin/subjects/${r.id}`); load(); } }}><Trash2 size={14} /></button>
            </div>
          )},
        ]}
      />
      <Modal open={open} title={editing ? 'Edit Subject' : 'Add Subject'} onClose={() => setOpen(false)}>
        <form onSubmit={handleSave}>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Code *</label><input className="form-control" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Name *</label><input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          </div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Course *</label>
              <select className="form-control" required value={form.course_id} onChange={(e) => setForm({ ...form, course_id: e.target.value })}>
                <option value="">Select...</option>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label">Department</label>
              <select className="form-control" value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })}>
                <option value="">Select...</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group"><label className="form-label">Assign Faculty</label>
            <select className="form-control" value={form.faculty_id} onChange={(e) => setForm({ ...form, faculty_id: e.target.value })}>
              <option value="">Unassigned</option>
              {faculty.map((f) => <option key={f.id} value={f.id}>{f.full_name} ({f.department_name || 'Faculty'})</option>)}
            </select>
          </div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Semester</label><input type="number" min="1" max="12" className="form-control" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Credits</label><input type="number" min="1" max="10" className="form-control" value={form.credits} onChange={(e) => setForm({ ...form, credits: e.target.value })} /></div>
          </div>
          <div className="flex justify-between mt-2">
            <button type="button" className="btn btn-outline" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
