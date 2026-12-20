import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Clock, DollarSign, BookOpen } from 'lucide-react';
import api, { formatCurrency } from '../../services/api';

export default function CoursesPage() {
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get('/public/courses', { params: { search: search || undefined, level: level || undefined } })
      .then((r) => setCourses(r.data))
      .finally(() => setLoading(false));
  }, [search, level]);

  return (
    <div>
      <div className="page-banner">
        <div className="container">
          <span className="section-kicker" style={{ color: '#93c5fd' }}>Degree Programs</span>
          <h1>Courses & Academic Programs</h1>
          <p>Undergraduate and postgraduate pathways crafted for high-impact careers and research.</p>
        </div>
      </div>

      <section className="section">
        <div className="container">
          <div className="card mb-3 flex items-center justify-between flex-wrap gap-2">
            <div className="input-icon-wrap" style={{ flex: '1 1 260px', maxWidth: 400 }}>
              <Search size={16} className="input-icon" />
              <input className="form-control" placeholder="Search courses or departments..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="flex gap-2">
              {['', 'Undergraduate', 'Postgraduate'].map((lvl) => (
                <button key={lvl || 'all'} className={`btn btn-sm ${level === lvl ? 'btn-primary' : 'btn-outline'}`} onClick={() => setLevel(lvl)}>
                  {lvl || 'All Levels'}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div style={{ display: 'grid', placeItems: 'center', padding: '3rem' }}><div className="spinner" /></div>
          ) : (
            <div className="grid-3">
              {courses.map((c) => (
                <div key={c.id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <div className="flex items-center justify-between">
                    <span className="badge badge-info">{c.code}</span>
                    <span className="badge badge-neutral">{c.degree_level}</span>
                  </div>
                  <h3 style={{ fontSize: '1.15rem', marginBottom: 0 }}>{c.name}</h3>
                  <div className="text-xs fw-600" style={{ color: 'var(--royal-600)' }}>{c.department_name}</div>
                  <p className="text-sm" style={{ flex: 1 }}>{c.description}</p>
                  <div className="text-xs text-muted flex flex-wrap gap-3" style={{ paddingTop: '0.7rem', borderTop: '1px solid var(--border-color)' }}>
                    <span className="flex items-center gap-1"><Clock size={13} /> {c.duration_years} Years ({c.total_semesters} Sems)</span>
                    <span className="flex items-center gap-1"><BookOpen size={13} /> {c.subject_count} Subjects</span>
                    <span className="flex items-center gap-1"><DollarSign size={13} /> {formatCurrency(c.annual_fee)}/yr</span>
                  </div>
                  <Link to="/admissions" className="btn btn-primary btn-sm mt-1">Apply for Program</Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
