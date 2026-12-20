import { useState } from 'react';
import { Camera, Save } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Avatar from '../../components/Avatar';

export default function FacultyProfile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    office_room: user?.office_room || '',
    office_hours: user?.office_hours || '',
    bio: user?.faculty_bio || '',
  });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/auth/profile', form);
      setUser(data.user);
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('avatar', file);
    try {
      const { data } = await api.post('/auth/avatar', fd);
      setUser(data.user);
      toast.success('Profile picture updated!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header"><div><h1>Faculty Profile</h1><p>Manage your academic profile and student office hours.</p></div></div>
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="flex items-center gap-3 mb-3">
            <Avatar name={user?.full_name} src={user?.avatar_url} size={76} />
            <div>
              <h2 style={{ fontSize: '1.3rem', margin: 0 }}>{user?.full_name}</h2>
              <div className="text-sm" style={{ color: 'var(--royal-600)' }}>{user?.designation}</div>
              <label className="btn btn-outline btn-sm mt-1" style={{ cursor: 'pointer' }}>
                <Camera size={14} /> Update Photo
                <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={handleAvatar} />
              </label>
            </div>
          </div>
          <div style={{ display: 'grid', gap: '0.55rem', fontSize: '0.9rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
            <div><strong>Employee ID:</strong> {user?.employee_code}</div>
            <div><strong>Email:</strong> {user?.email}</div>
            <div><strong>Department:</strong> {user?.faculty_department_name || '—'}</div>
            <div><strong>Qualification:</strong> {user?.qualification || '—'}</div>
            <div><strong>Specialization:</strong> {user?.specialization || '—'}</div>
          </div>
        </div>
        <div className="card">
          <h3 className="mb-2">Edit Profile</h3>
          <form onSubmit={handleSave}>
            <div className="form-group"><label className="form-label">Full Name</label><input className="form-control" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Phone</label><input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="form-grid">
              <div className="form-group"><label className="form-label">Office Room</label><input className="form-control" value={form.office_room} onChange={(e) => setForm({ ...form, office_room: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Office Hours</label><input className="form-control" value={form.office_hours} onChange={(e) => setForm({ ...form, office_hours: e.target.value })} /></div>
            </div>
            <div className="form-group"><label className="form-label">Bio</label><textarea className="form-control" rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></div>
            <button className="btn btn-primary" disabled={saving}><Save size={16} /> {saving ? 'Saving...' : 'Save Changes'}</button>
          </form>
        </div>
      </div>
    </div>
  );
}
