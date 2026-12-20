import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import Logo from '../../components/Logo';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function RegisterPage() {
  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    full_name: '', email: '', phone: '', password: '', confirmPassword: '', department_id: '', course_id: '', branch: '',
  });
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/public/departments').then((r) => setDepartments(r.data)).catch(() => {});
    api.get('/public/courses').then((r) => setCourses(r.data)).catch(() => {});
  }, []);

  const filteredCourses = form.department_id
    ? courses.filter((c) => String(c.department_id) === String(form.department_id))
    : courses;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) return setError('Password must be at least 8 characters long.');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.');
    setLoading(true);
    try {
      const user = await register({
        full_name: form.full_name,
        email: form.email,
        phone: form.phone,
        password: form.password,
        department_id: form.department_id || null,
        course_id: form.course_id || null,
        branch: form.branch || null,
      });
      toast.success(`Account created! Welcome, ${user.full_name}.`);
      navigate('/student');
    } catch (err) {
      const msg = getErrorMessage(err);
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
          <h1 style={{ color: '#fff', fontSize: '2.4rem', marginBottom: '1rem' }}>
            Start Your Student Journey
          </h1>
          <p style={{ color: '#dbeafe', fontSize: '1.02rem' }}>
            Register your official My College student account to receive your student ID,
            hall ticket number, enrolled subjects, and instant dashboard access.
          </p>
        </div>
        <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>Faculty & Admin accounts are provisioned by the Administrator.</div>
      </div>

      <div className="auth-form-side">
        <div className="auth-card" style={{ maxWidth: 520 }}>
          <h2 style={{ fontSize: '1.6rem', marginBottom: '0.3rem' }}>Student Registration</h2>
          <p className="text-sm mb-2">Create your account connected directly to PostgreSQL.</p>

          {error && (
            <div style={{ background: 'var(--danger-bg)', color: 'var(--danger-text)', padding: '0.7rem 0.9rem', borderRadius: 8, fontSize: '0.85rem', marginBottom: '1rem' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <div className="input-icon-wrap">
                <User size={16} className="input-icon" />
                <input className="form-control" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Jordan Rivera" />
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Email *</label>
                <div className="input-icon-wrap">
                  <Mail size={16} className="input-icon" />
                  <input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="jordan@mycollege.edu" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <div className="input-icon-wrap">
                  <Phone size={16} className="input-icon" />
                  <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1 (555) 019-2834" />
                </div>
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Department</label>
                <select className="form-control" value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value, course_id: '' })}>
                  <option value="">Select department</option>
                  {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Course / Program</label>
                <select className="form-control" value={form.course_id} onChange={(e) => setForm({ ...form, course_id: e.target.value })}>
                  <option value="">Select course</option>
                  {filteredCourses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Password *</label>
                <div className="input-icon-wrap">
                  <Lock size={16} className="input-icon" />
                  <input
                    type={showPwd ? 'text' : 'password'}
                    className="form-control"
                    required
                    minLength={8}
                    placeholder="Min 8 chars"
                    style={{ paddingRight: '2.3rem' }}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                  <button type="button" className="input-action" onClick={() => setShowPwd((v) => !v)}>
                    {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Confirm Password *</label>
                <input type="password" className="form-control" required value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Creating Account...' : <>Create Account <ArrowRight size={18} /></>}
            </button>
          </form>

          <div style={{ marginTop: '1.2rem', textAlign: 'center', fontSize: '0.88rem' }} className="text-muted">
            Already registered? <Link to="/login" style={{ color: 'var(--royal-600)', fontWeight: 600 }}>Sign In</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
