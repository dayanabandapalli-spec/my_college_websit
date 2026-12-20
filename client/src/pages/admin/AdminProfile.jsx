import { useState } from 'react';
import { Save } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Avatar from '../../components/Avatar';

export default function AdminProfile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ full_name: user?.full_name || '', phone: user?.phone || '' });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/auth/profile', form);
      setUser(data.user);
      toast.success('Admin profile updated.');
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <div className="page-header"><div><h1>Admin Profile</h1><p>Manage administrator account details.</p></div></div>
      <div className="card" style={{ maxWidth: 560 }}>
        <div className="flex items-center gap-3 mb-3">
          <Avatar name={user?.full_name} src={user?.avatar_url} size={68} />
          <div>
            <h2 style={{ margin: 0, fontSize: '1.3rem' }}>{user?.full_name}</h2>
            <div className="text-sm text-muted">{user?.email}</div>
            <span className="badge badge-info mt-1">Administrator</span>
          </div>
        </div>
        <form onSubmit={handleSave}>
          <div className="form-group"><label className="form-label">Full Name</label><input className="form-control" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Phone</label><input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <button className="btn btn-primary" disabled={saving}><Save size={16} /> {saving ? 'Saving...' : 'Save Changes'}</button>
        </form>
      </div>
    </div>
  );
}
