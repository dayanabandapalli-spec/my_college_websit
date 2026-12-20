import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, ShieldCheck } from 'lucide-react';
import Logo from '../../components/Logo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../services/api';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.full_name}!`);
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'faculty') navigate('/faculty');
      else navigate('/student');
    } catch (err) {
      const msg = getErrorMessage(err, 'Invalid email or password.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split">
      <div className="auth-brand-side">
        <Link to="/"><Logo light /></Link>
        <div style={{ maxWidth: 460 }}>
          <h1 style={{ color: '#fff', fontSize: '2.5rem', marginBottom: '1rem' }}>
            One Unified Portal for My College
          </h1>
          <p style={{ color: '#dbeafe', fontSize: '1.05rem' }}>
            Access attendance analytics, examination results, assignments, timetables, fee ledgers,
            and private Campus Connect messaging from one secure platform.
          </p>
          <div className="flex items-center gap-2 mt-3" style={{ color: '#93c5fd', fontSize: '0.88rem' }}>
            <ShieldCheck size={18} /> Protected by JWT & bcrypt role-based security
          </div>
        </div>
        <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>© {new Date().getFullYear()} My College</div>
      </div>

      <div className="auth-form-side">
        <div className="auth-card">
          <div style={{ marginBottom: '1.6rem' }}>
            <h2 style={{ fontSize: '1.7rem', marginBottom: '0.3rem' }}>Sign In</h2>
            <p className="text-sm mb-0">Enter your My College email and password to continue.</p>
          </div>

          {error && (
            <div style={{ background: 'var(--danger-bg)', color: 'var(--danger-text)', padding: '0.75rem 0.9rem', borderRadius: 8, fontSize: '0.85rem', marginBottom: '1rem' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div className="input-icon-wrap">
                <Mail size={16} className="input-icon" />
                <input
                  type="email"
                  className="form-control"
                  required
                  placeholder="you@mycollege.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="input-icon-wrap">
                <Lock size={16} className="input-icon" />
                <input
                  type={showPwd ? 'text' : 'password'}
                  className="form-control"
                  required
                  placeholder="Enter your password"
                  style={{ paddingRight: '2.5rem' }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button type="button" className="input-action" onClick={() => setShowPwd((v) => !v)} aria-label="Toggle password visibility">
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: '0.5rem' }} disabled={loading}>
              {loading ? 'Signing in...' : <>Sign In <ArrowRight size={18} /></>}
            </button>
          </form>

          <div style={{ marginTop: '1.3rem', textAlign: 'center', fontSize: '0.88rem' }} className="text-muted">
            New student? <Link to="/register" style={{ color: 'var(--royal-600)', fontWeight: 600 }}>Create Student Account</Link>
          </div>
          <div style={{ marginTop: '0.6rem', textAlign: 'center', fontSize: '0.82rem' }}>
            <Link to="/" className="text-muted">← Back to Homepage</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
