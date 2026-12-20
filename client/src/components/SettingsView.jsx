import { useState } from 'react';
import { Lock, Sun, Moon, ShieldCheck } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';

export default function SettingsView() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (form.newPassword.length < 8) return toast.error('New password must be at least 8 characters.');
    if (form.newPassword !== form.confirmPassword) return toast.error('New passwords do not match.');
    setSaving(true);
    try {
      const { data } = await api.put('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      toast.success(data.message);
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Account Settings</h1>
          <p>Manage security, password, and display preferences.</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 className="flex items-center gap-2 mb-2"><Lock size={19} color="var(--royal-600)" /> Change Password</h3>
          <form onSubmit={handlePasswordChange}>
            <div className="form-group">
              <label className="form-label">Current Password</label>
              <input
                type="password"
                className="form-control"
                required
                value={form.currentPassword}
                onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input
                type="password"
                className="form-control"
                required
                minLength={8}
                placeholder="Minimum 8 characters"
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input
                type="password"
                className="form-control"
                required
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
          <div className="card">
            <h3 className="flex items-center gap-2 mb-2">
              {theme === 'light' ? <Sun size={19} color="#d97706" /> : <Moon size={19} color="#60a5fa" />}
              Appearance
            </h3>
            <p className="text-sm">Switch between crisp Light Mode and comfortable Dark Mode across all portals.</p>
            <button className="btn btn-outline" onClick={toggleTheme}>
              {theme === 'light' ? <><Moon size={16} /> Switch to Dark Mode</> : <><Sun size={16} /> Switch to Light Mode</>}
            </button>
          </div>

          <div className="card">
            <h3 className="flex items-center gap-2 mb-2"><ShieldCheck size={19} color="#059669" /> Account Summary</h3>
            <div className="text-sm" style={{ display: 'grid', gap: '0.5rem' }}>
              <div><strong>Email:</strong> {user?.email}</div>
              <div><strong>Role:</strong> <span className="badge badge-info">{user?.role}</span></div>
              <div><strong>Status:</strong> <span className="badge badge-success">Active</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
