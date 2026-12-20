import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import Avatar from '../../components/Avatar';
import StatusBadge from '../../components/StatusBadge';

const EMPTY = {
  full_name: '', email: '', password: '', phone: '', hall_ticket_no: '',
  department_id: '', course_id: '', branch: '', current_year: 1, current_semester: 1, section: 'A', reset_password: '',
};

export default function AdminStudents() {
  const toast = useToast();
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [deptFilter, setDeptFilter] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = () => api.get('/admin/students', { params: { departmentId: deptFilter || undefined } }).then((r) => setStudents(r.data));

  useEffect(() => {
    api.get('/admin/departments').then((r) => setDepartments(r.data));
    api.get('/admin/courses').then((r) => setCourses(r.data));
  }, []);

  useEffect(() => { load(); }, [deptFilter]);

  const openAdd = () => { setEditing(null); setForm(EMPTY); setOpen(true); };
  const openEdit = (row) => {
    setEditing(row);
    setForm({
      full_name: row.full_name, email: row.email, phone: row.phone || '', hall_ticket_no: row.hall_ticket_no,
      department_id: row.department_id || '', course_id: row.course_id || '', branch: row.branch || '',
      current_year: row.current_year, current_semester: row.current_semester, section: row.section || 'A', reset_password: '',
    });
    setOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/admin/students/${editing.id}`, form);
        toast.success('Student record updated.');
      } else {
        await api.post('/admin/students', form);
        toast.success('Student added successfully.');
      }
      setOpen(false);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete student ${row.full_name}? This removes their account and related records.`)) return;
    try {
      await api.delete(`/admin/students/${row.id}`);
      toast.success('Student deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div><h1>Student Management</h1><p>Add, edit, filter, reset passwords, and manage student accounts.</p></div>
        <button className="btn btn-primary" onClick={openAdd}><Plus size={16} /> Add Student</button>
      </div>

      <DataTable
        data={students}
        searchKeys={['full_name', 'email', 'hall_ticket_no', 'student_code', 'course_name']}
        searchPlaceholder="Search by name, hall ticket, or email..."
        toolbarExtra={
          <select className="form-control" style={{ maxWidth: 220 }} value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
            <option value="">All Departments</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        }
        columns={[
          { key: 'full_name', label: 'Student', sortable: true, render: (r) => <div className="flex items-center gap-2"><Avatar name={r.full_name} src={r.avatar_url} size={32} /><div><div className="fw-600">{r.full_name}</div><div className="text-xs text-muted">{r.email}</div></div></div> },
          { key: 'hall_ticket_no', label: 'Hall Ticket', sortable: true },
          { key: 'department_name', label: 'Department', sortable: true },
          { key: 'course_name', label: 'Course' },
          { key: 'current_semester', label: 'Year/Sem', render: (r) => `Y${r.current_year} / S${r.current_semester}-${r.section}` },
          { key: 'is_active', label: 'Status', render: (r) => <StatusBadge status={r.is_active ? 'active' : 'inactive'} /> },
          { key: 'actions', label: 'Actions', render: (r) => (
            <div className="flex gap-1">
              <button className="btn btn-outline btn-sm btn-icon" onClick={() => openEdit(r)} title="Edit"><Pencil size={14} /></button>
              <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(r)} title="Delete"><Trash2 size={14} /></button>
            </div>
          )},
        ]}
      />

      <Modal open={open} title={editing ? 'Edit Student' : 'Add New Student'} onClose={() => setOpen(false)}>
        <form onSubmit={handleSave}>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Full Name *</label><input className="form-control" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Email *</label><input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          </div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Phone</label><input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Hall Ticket No.</label><input className="form-control" placeholder="Auto-generated if blank" value={form.hall_ticket_no} onChange={(e) => setForm({ ...form, hall_ticket_no: e.target.value })} /></div>
          </div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Department</label>
              <select className="form-control" value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })}>
                <option value="">Select...</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label">Course</label>
              <select className="form-control" value={form.course_id} onChange={(e) => setForm({ ...form, course_id: e.target.value })}>
                <option value="">Select...</option>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Year</label><input type="number" min="1" max="5" className="form-control" value={form.current_year} onChange={(e) => setForm({ ...form, current_year: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Semester</label><input type="number" min="1" max="10" className="form-control" value={form.current_semester} onChange={(e) => setForm({ ...form, current_semester: e.target.value })} /></div>
          </div>
          {!editing ? (
            <div className="form-group"><label className="form-label">Initial Password</label><input type="password" className="form-control" placeholder="Default: College@2026" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          ) : (
            <div className="form-group"><label className="form-label">Reset Password (Optional)</label><input type="password" className="form-control" placeholder="Leave blank to keep existing" value={form.reset_password} onChange={(e) => setForm({ ...form, reset_password: e.target.value })} /></div>
          )}
          <div className="flex justify-between mt-2">
            <button type="button" className="btn btn-outline" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">{editing ? 'Update Student' : 'Create Student'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
