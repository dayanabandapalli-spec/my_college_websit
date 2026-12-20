import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Users, GraduationCap, Building2, BookOpen, Calendar,
  MapPin, Award, Sparkles, Megaphone, Star, ChevronRight, Mail, Phone,
} from 'lucide-react';
import api, { formatDate } from '../../services/api';
import Avatar from '../../components/Avatar';
import StatusBadge from '../../components/StatusBadge';

function AnimatedStat({ target, label, icon: Icon }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    const num = Number(target || 0);
    if (!num) { setVal(0); return; }
    let start = 0;
    const step = Math.max(1, Math.ceil(num / 24));
    const timer = setInterval(() => {
      start += step;
      if (start >= num) { setVal(num); clearInterval(timer); }
      else setVal(start);
    }, 28);
    return () => clearInterval(timer);
  }, [target]);

  return (
    <div className="card card-hover flex items-center gap-3" style={{ padding: '1.4rem' }}>
      <div className="stat-icon" style={{ background: 'var(--royal-50)', color: 'var(--royal-600)' }}>
        <Icon size={24} />
      </div>
      <div>
        <div className="stat-value" style={{ fontSize: '1.9rem' }}>{val.toLocaleString()}+</div>
        <div className="text-sm fw-600 text-muted">{label}</div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/public/home')
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const stats = data?.stats || { students: 0, faculty: 0, departments: 0, courses: 0 };

  return (
    <div>
      {/* Hero */}
      <section className="hero">
        <div className="container">
          <div className="hero-content">
            <div className="hero-eyebrow">
              <Sparkles size={14} /> Admissions Open for 2027 Academic Session
            </div>
            <h1>Shape Your Future at My College</h1>
            <p>
              A premier institution uniting world-class faculty, modern research laboratories,
              industry-aligned degree programs, and a connected digital campus experience.
            </p>
            <div className="hero-cta">
              <Link to="/admissions" className="btn btn-white btn-lg">
                Apply for Admission <ArrowRight size={18} />
              </Link>
              <Link to="/courses" className="btn btn-outline btn-lg" style={{ borderColor: 'rgba(255,255,255,0.45)', color: '#fff' }}>
                Explore Programs
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats overlap */}
      <section style={{ marginTop: '-2.6rem', position: 'relative', zIndex: 5 }}>
        <div className="container">
          <div className="grid-4">
            <AnimatedStat target={stats.students} label="Active Students" icon={Users} />
            <AnimatedStat target={stats.faculty} label="Expert Faculty" icon={GraduationCap} />
            <AnimatedStat target={stats.departments} label="Departments" icon={Building2} />
            <AnimatedStat target={stats.courses} label="Academic Programs" icon={BookOpen} />
          </div>
        </div>
      </section>

      {/* Introduction & Mission */}
      <section className="section">
        <div className="container grid-2" style={{ alignItems: 'center', gap: '2.5rem' }}>
          <div>
            <span className="section-kicker">Welcome to My College</span>
            <h2 style={{ fontSize: '2.1rem', fontWeight: 800, marginBottom: '1rem' }}>
              Inspiring Academic Excellence Since 1995
            </h2>
            <p>
              At My College, we combine foundational scholarship with practical discovery. Our students
              collaborate directly with faculty mentors, tackle real-world engineering and management
              challenges, and thrive in a vibrant, inclusive campus community.
            </p>
            <div className="grid-2 mt-2" style={{ gap: '0.9rem' }}>
              <div className="card" style={{ padding: '1rem', background: 'var(--royal-50)', borderColor: 'var(--royal-100)' }}>
                <div className="fw-600 flex items-center gap-1" style={{ color: 'var(--royal-700)' }}><Award size={16} /> Our Mission</div>
                <p className="text-sm mb-0 mt-1">Deliver transformative education grounded in ethics, research, and career readiness.</p>
              </div>
              <div className="card" style={{ padding: '1rem', background: 'var(--bg-subtle)' }}>
                <div className="fw-600 flex items-center gap-1"><Sparkles size={16} color="var(--royal-600)" /> Our Vision</div>
                <p className="text-sm mb-0 mt-1">Be a globally recognized hub for innovation, leadership, and lifelong learning.</p>
              </div>
            </div>
            <Link to="/about" className="btn btn-primary mt-3">
              Learn More About Us <ChevronRight size={17} />
            </Link>
          </div>
          <div style={{ borderRadius: 'var(--radius-xl)', overflow: 'hidden', boxShadow: 'var(--shadow-lg)' }}>
            <img src="/images/campus-hero.jpg" alt="My College campus courtyard" style={{ width: '100%', height: 390, objectFit: 'cover' }} />
          </div>
        </div>
      </section>

      {/* Departments */}
      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <span className="section-kicker">Academic Schools</span>
            <h2>Explore Our Departments</h2>
            <p>Industry-aligned faculties equipped with specialized labs and distinguished educators.</p>
          </div>
          {loading ? (
            <div style={{ display: 'grid', placeItems: 'center', padding: '2rem' }}><div className="spinner" /></div>
          ) : (
            <div className="grid-3">
              {(data?.departments || []).map((dept) => (
                <div key={dept.id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <div className="flex items-center justify-between">
                    <span className="badge badge-info">{dept.code}</span>
                    <span className="text-xs text-muted">{dept.course_count} Programs</span>
                  </div>
                  <h3 style={{ fontSize: '1.15rem', margin: '0.2rem 0 0' }}>{dept.name}</h3>
                  <p className="text-sm" style={{ flex: 1 }}>{dept.description}</p>
                  <div className="flex items-center justify-between text-xs text-muted" style={{ paddingTop: '0.65rem', borderTop: '1px solid var(--border-color)' }}>
                    <span>HOD: {dept.head_name || 'Faculty Chair'}</span>
                    <span>{dept.faculty_count} Faculty</span>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div style={{ textAlign: 'center', marginTop: '2rem' }}>
            <Link to="/departments" className="btn btn-outline">View All Departments</Link>
          </div>
        </div>
      </section>

      {/* Faculty Showcase */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="section-kicker">Distinguished Educators</span>
            <h2>Meet Our Faculty</h2>
            <p>Dedicated professors and researchers guiding students toward breakthrough careers.</p>
          </div>
          <div className="grid-3">
            {(data?.faculty || []).slice(0, 3).map((f) => (
              <div key={f.id} className="card card-hover" style={{ textAlign: 'center' }}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.9rem' }}>
                  <Avatar name={f.full_name} src={f.avatar_url} size={74} />
                </div>
                <h3 style={{ fontSize: '1.12rem', marginBottom: '0.2rem' }}>{f.full_name}</h3>
                <div className="text-sm fw-600" style={{ color: 'var(--royal-600)' }}>{f.designation}</div>
                <div className="text-xs text-muted mt-1">{f.department_name}</div>
                <p className="text-sm mt-2 mb-0">{f.specialization || f.qualification}</p>
              </div>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: '2rem' }}>
            <Link to="/faculty-directory" className="btn btn-outline">Explore Full Faculty Directory</Link>
          </div>
        </div>
      </section>

      {/* Notices & Events split */}
      <section className="section section-alt">
        <div className="container grid-2" style={{ gap: '2rem', alignItems: 'start' }}>
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="flex items-center gap-2" style={{ fontSize: '1.5rem', margin: 0 }}>
                <Megaphone size={22} color="var(--royal-600)" /> Latest Notices
              </h2>
              <Link to="/notices" className="text-sm fw-600" style={{ color: 'var(--royal-600)' }}>View all</Link>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              {(data?.notices || []).map((n) => (
                <div key={n.id} className="card" style={{ padding: '1rem 1.2rem' }}>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <StatusBadge status="active" label={n.category} />
                    <span className="text-xs text-muted">{formatDate(n.created_at)}</span>
                  </div>
                  <h4 style={{ fontSize: '1rem', marginBottom: '0.25rem' }}>{n.title}</h4>
                  <p className="text-sm mb-0">{n.content}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="flex items-center gap-2" style={{ fontSize: '1.5rem', margin: 0 }}>
                <Calendar size={22} color="var(--royal-600)" /> Upcoming Events
              </h2>
              <Link to="/events" className="text-sm fw-600" style={{ color: 'var(--royal-600)' }}>View all</Link>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              {(data?.events || []).map((ev) => (
                <div key={ev.id} className="card flex gap-3" style={{ padding: '1rem 1.2rem', alignItems: 'center' }}>
                  <div
                    style={{
                      width: 60, height: 60, borderRadius: 12, flexShrink: 0,
                      background: 'linear-gradient(135deg, var(--royal-600), var(--navy-900))',
                      color: '#fff', display: 'grid', placeItems: 'center', textAlign: 'center', lineHeight: 1.1,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', opacity: 0.85 }}>
                        {new Date(ev.event_date).toLocaleString('en-US', { month: 'short' })}
                      </div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                        {new Date(ev.event_date).getDate()}
                      </div>
                    </div>
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <h4 style={{ fontSize: '1rem', marginBottom: '0.2rem' }}>{ev.title}</h4>
                    <div className="text-xs text-muted flex items-center gap-1"><MapPin size={13} /> {ev.venue}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Gallery */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="section-kicker">Campus Life</span>
            <h2>Life at My College</h2>
            <p>Modern laboratories, vibrant student commons, and inspiring architectural spaces.</p>
          </div>
          <div className="grid-3">
            {(data?.gallery || []).map((item) => (
              <div key={item.id} className="card card-hover" style={{ padding: 0, overflow: 'hidden' }}>
                <img src={item.image_url} alt={item.title} style={{ width: '100%', height: 210, objectFit: 'cover' }} />
                <div style={{ padding: '0.95rem 1.1rem' }}>
                  <div className="text-xs fw-600" style={{ color: 'var(--royal-600)' }}>{item.category}</div>
                  <h4 style={{ fontSize: '1rem', margin: '0.15rem 0 0' }}>{item.title}</h4>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <span className="section-kicker">Student Voices</span>
            <h2>What Our Students & Alumni Say</h2>
          </div>
          <div className="grid-3">
            {(data?.testimonials || []).map((t) => (
              <div key={t.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div className="flex gap-1" style={{ color: '#f59e0b' }}>
                  {Array.from({ length: t.rating || 5 }).map((_, i) => <Star key={i} size={15} fill="#f59e0b" />)}
                </div>
                <p style={{ fontStyle: 'italic', flex: 1 }}>“{t.quote}”</p>
                <div className="flex items-center gap-2">
                  <Avatar name={t.author_name} size={40} />
                  <div>
                    <div className="fw-600 text-sm">{t.author_name}</div>
                    <div className="text-xs text-muted">{t.author_role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="section" style={{ background: 'linear-gradient(135deg, var(--navy-950), var(--royal-700))', color: '#fff' }}>
        <div className="container flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 style={{ color: '#fff', fontSize: '2rem', marginBottom: '0.4rem' }}>Ready to Begin Your Journey?</h2>
            <p style={{ color: '#dbeafe', margin: 0 }}>Apply online in minutes or speak with our admissions counselors.</p>
            <div className="flex flex-wrap gap-3 mt-2 text-sm" style={{ color: '#cbd5e1' }}>
              <span className="flex items-center gap-1"><Mail size={15} /> admissions@mycollege.edu</span>
              <span className="flex items-center gap-1"><Phone size={15} /> +1 (555) 200-4400</span>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Link to="/admissions" className="btn btn-white btn-lg">Start Application</Link>
            <Link to="/contact" className="btn btn-outline btn-lg" style={{ borderColor: 'rgba(255,255,255,0.45)', color: '#fff' }}>Contact Desk</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
