import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';

export default function AdminTimetable() {
  const toast = useToast();
  const [slots, setSlots] = useState([]);
  const [courses, setCourses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ course_id: '', subject_id: '', faculty_id: '', semester: 3, section: 'A', day_of_week: 'Monday', start_time: '09:00', end_time: '10:00', room: 'TB-101' });

  const load = () => api.get('/admin/timetable').then((r) => setSlots(r.data));
  useEffect(() => {
    load();
    api.get('/admin/courses').then((r) => setCourses(r.data));
    api.get('/admin/subjects').then((r) => setSubjects(r.data));
    api.get('/admin/faculty').then((r) => setFaculty(r.data));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try { await api.post('/admin/timetable', form); toast.success('Slot added.'); setOpen(false); load(); }
    catch (err) { toast.error(getErrorMessage(err)); }
  };

  return (
    <div>
      <div className="page-header">
        <div><h1>Timetable Management</h1><p>Manage weekly class schedules for courses and rooms.</p></div>
        <button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={16} /> Add Slot</button>
      </div>
      <DataTable
        data={slots}
        searchKeys={['day_of_week', 'subject_code', 'course_name', 'room', 'faculty_name']}
        columns={[
          { key: 'day_of_week', label: 'Day', sortable: true },
          { key: 'start_time', label: 'Time', render: (r) => `${r.start_time.slice(0, 5)} – ${r.end_time.slice(0, 5)}` },
          { key: 'subject_code', label: 'Subject', render: (r) => `${r.subject_code} · ${r.subject_name}` },
          { key: 'course_name', label: 'Course' },
          { key: 'faculty_name', label: 'Faculty' },
          { key: 'room', label: 'Room' },
          { key: 'actions', label: '', render: (r) => <button className="btn btn-danger btn-sm btn-icon" onClick={async () => { await api.delete(`/admin/timetable/${r.id}`); load(); }}><Trash2 size={14} /></button> },
        ]}
      />
      <Modal open={open} title="Add Timetable Slot" onClose={() => setOpen(false)}>
        <form onSubmit={handleSave}>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Course *</label><select className="form-control" required value={form.course_id} onChange={(e) => setForm({ ...form, course_id: e.target.value })}><option value="">Select...</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Subject *</label><select className="form-control" required value={form.subject_id} onChange={(e) => setForm({ ...form, subject_id: e.target.value })}><option value="">Select...</option>{subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}</select></div>
          </div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Faculty</label><select className="form-control" value={form.faculty_id} onChange={(e) => setForm({ ...form, faculty_id: e.target.value })}><option value="">Select...</option>{faculty.map((f) => <option key={f.id} value={f.id}>{f.full_name}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Day</label><select className="form-control" value={form.day_of_week} onChange={(e) => setForm({ ...form, day_of_week: e.target.value })}>{['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map((d) => <option key={d}>{d}</option>)}</select></div>
          </div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Start Time</label><input type="time" className="form-control" required value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">End Time</label><input type="time" className="form-control" required value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} /></div>
          </div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Semester</label><input type="number" className="form-control" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Room *</label><input className="form-control" required value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} /></div>
          </div>
          <div className="flex justify-between mt-2">
            <button type="button" className="btn btn-outline" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Slot</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
