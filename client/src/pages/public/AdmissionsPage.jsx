import { useEffect, useState } from 'react';
import { CheckCircle2, FileText, Send } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function AdmissionsPage() {
  const toast = useToast();
  const [courses, setCourses] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    full_name: '', email: '', phone: '', course_id: '', previous_school: '', percentage: '', statement: '',
  });

  useEffect(() => {
    api.get('/public/courses').then((r) => setCourses(r.data));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/public/admissions', form);
      toast.success(data.message);
      setSubmitted(true);
      setForm({ full_name: '', email: '', phone: '', course_id: '', previous_school: '', percentage: '', statement: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-banner">
        <div className="container">
          <span className="section-kicker" style={{ color: '#93c5fd' }}>Join My College</span>
          <h1>Admissions 2027</h1>
          <p>Simple, transparent admissions with merit-based scholarships and dedicated academic advising.</p>
        </div>
      </div>

      <section className="section">
        <div className="container grid-2" style={{ gap: '2rem', alignItems: 'start' }}>
          <div>
            <h2>How to Apply</h2>
            <p>Complete the online inquiry/application form and our admissions office will review your credentials within 3 business days.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', marginTop: '1.2rem' }}>
              {[
                ['1. Submit Application', 'Select your preferred academic program and enter academic history.'],
                ['2. Eligibility Review', 'Admissions faculty assess grades, prerequisites, and scholarship eligibility.'],
                ['3. Offer & Enrollment', 'Receive your acceptance letter, student ID, and portal login credentials.'],
              ].map(([title, desc]) => (
                <div key={title} className="card" style={{ padding: '1rem 1.2rem' }}>
                  <div className="fw-600 flex items-center gap-2"><FileText size={16} color="var(--royal-600)" /> {title}</div>
                  <p className="text-sm mb-0 mt-1">{desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            {submitted ? (
              <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                <CheckCircle2 size={52} color="#059669" style={{ margin: '0 auto 1rem' }} />
                <h3>Application Submitted!</h3>
                <p>Thank you for applying to My College. We have recorded your application in our admissions database.</p>
                <button className="btn btn-primary" onClick={() => setSubmitted(false)}>Submit Another Application</button>
              </div>
            ) : (
              <>
                <h3 className="mb-2">Online Admission Application</h3>
                <form onSubmit={handleSubmit}>
                  <div className="form-group">
                    <label className="form-label">Full Name *</label>
                    <input className="form-control" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
                  </div>
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Email Address *</label>
                      <input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone Number *</label>
                      <input className="form-control" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Preferred Program</label>
                    <select className="form-control" value={form.course_id} onChange={(e) => setForm({ ...form, course_id: e.target.value })}>
                      <option value="">Select a course...</option>
                      {courses.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.degree_level})</option>)}
                    </select>
                  </div>
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Previous School / College</label>
                      <input className="form-control" value={form.previous_school} onChange={(e) => setForm({ ...form, previous_school: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Aggregate Percentage (%)</label>
                      <input type="number" step="0.1" min="0" max="100" className="form-control" value={form.percentage} onChange={(e) => setForm({ ...form, percentage: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Statement of Purpose</label>
                    <textarea className="form-control" rows={3} placeholder="Tell us about your academic goals..." value={form.statement} onChange={(e) => setForm({ ...form, statement: e.target.value })} />
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
                    <Send size={16} /> {submitting ? 'Submitting...' : 'Submit Application'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
