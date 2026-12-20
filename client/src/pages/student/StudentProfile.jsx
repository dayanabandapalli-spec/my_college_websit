import { useState } from 'react';
import { Camera, Save } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Avatar from '../../components/Avatar';

export default function StudentProfile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    guardian_name: user?.guardian_name || '',
    guardian_phone: user?.guardian_phone || '',
    bio: user?.student_bio || '',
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
    setUploading(true);
    try {
      const { data } = await api.post('/auth/avatar', fd);
      setUser(data.user);
      toast.success('Profile picture updated!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My Profile</h1>
          <p>View your academic identifiers and update contact details.</p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="flex items-center gap-3 mb-3">
            <Avatar name={user?.full_name} src={user?.avatar_url} size={78} />
            <div>
              <h2 style={{ fontSize: '1.3rem', margin: 0 }}>{user?.full_name}</h2>
              <div className="text-sm text-muted">{user?.email}</div>
              <label className="btn btn-outline btn-sm mt-1" style={{ cursor: 'pointer' }}>
                <Camera size={14} /> {uploading ? 'Uploading...' : 'Change Photo'}
                <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={handleAvatar} />
              </label>
            </div>
          </div>

          <div style={{ display: 'grid', gap: '0.6rem', fontSize: '0.9rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
            <div><strong>Student ID:</strong> {user?.student_code || '—'}</div>
            <div><strong>Hall Ticket Number:</strong> {user?.hall_ticket_no || '—'}</div>
            <div><strong>Department:</strong> {user?.student_department_name || '—'}</div>
            <div><strong>Course:</strong> {user?.course_name || '—'}</div>
            <div><strong>Branch:</strong> {user?.branch || '—'}</div>
            <div><strong>Academic Year:</strong> {user?.academic_year || '—'} (Year {user?.current_year}, Sem {user?.current_semester})</div>
          </div>
        </div>

        <div className="card">
          <h3 className="mb-2">Update Permitted Information</h3>
          <form onSubmit={handleSave}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-control" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Guardian Name</label>
                <input className="form-control" value={form.guardian_name} onChange={(e) => setForm({ ...form, guardian_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Guardian Phone</label>
                <input className="form-control" value={form.guardian_phone} onChange={(e) => setForm({ ...form, guardian_phone: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <textarea className="form-control" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Short Bio</label>
              <textarea className="form-control" rows={2} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} /> {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
