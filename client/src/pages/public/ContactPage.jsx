import { useState } from 'react';
import { MapPin, Phone, Mail, Clock, Send } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function ContactPage() {
  const toast = useToast();
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const { data } = await api.post('/public/contact', form);
      toast.success(data.message);
      setForm({ full_name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <div className="page-banner">
        <div className="container">
          <span className="section-kicker" style={{ color: '#93c5fd' }}>Get In Touch</span>
          <h1>Contact My College</h1>
          <p>Questions about programs, admissions, or campus visits? Our team is happy to help.</p>
        </div>
      </div>

      <section className="section">
        <div className="container grid-2" style={{ gap: '2rem', alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <h2>Campus Information</h2>
            {[
              { icon: MapPin, title: 'Address', value: '120 University Avenue, Academic District, Metro City 10025' },
              { icon: Phone, title: 'Admissions Helpline', value: '+1 (555) 200-4400' },
              { icon: Mail, title: 'Email Desk', value: 'admissions@mycollege.edu' },
              { icon: Clock, title: 'Office Hours', value: 'Monday – Friday, 8:30 AM – 5:30 PM' },
            ].map(({ icon: Icon, title, value }) => (
              <div key={title} className="card flex items-center gap-3" style={{ padding: '1rem 1.2rem' }}>
                <div className="stat-icon" style={{ background: 'var(--royal-50)', color: 'var(--royal-600)' }}>
                  <Icon size={20} />
                </div>
                <div>
                  <div className="text-xs fw-600 text-muted">{title}</div>
                  <div className="fw-600 text-sm">{value}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="card">
            <h3 className="mb-2">Send Us a Message</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input className="form-control" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email Address *</label>
                  <input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Subject *</label>
                  <input className="form-control" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Message *</label>
                <textarea className="form-control" rows={4} required minLength={10} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={sending}>
                <Send size={16} /> {sending ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
