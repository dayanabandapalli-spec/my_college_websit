import { useEffect, useState } from 'react';
import { Search, Mail, MapPin, Clock } from 'lucide-react';
import api from '../../services/api';
import Avatar from '../../components/Avatar';

export default function FacultyDirectoryPage() {
  const [faculty, setFaculty] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState('');
  const [deptId, setDeptId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/public/departments').then((r) => setDepartments(r.data));
  }, []);

  useEffect(() => {
    setLoading(true);
    api.get('/public/faculty', { params: { search: search || undefined, departmentId: deptId || undefined } })
      .then((r) => setFaculty(r.data))
      .finally(() => setLoading(false));
  }, [search, deptId]);

  return (
    <div>
      <div className="page-banner">
        <div className="container">
          <span className="section-kicker" style={{ color: '#93c5fd' }}>Academic Mentors</span>
          <h1>Faculty Directory</h1>
          <p>Connect with our accomplished professors, lecturers, and research supervisors.</p>
        </div>
      </div>

      <section className="section">
        <div className="container">
          <div className="card mb-3 flex items-center gap-2 flex-wrap">
            <div className="input-icon-wrap" style={{ flex: '1 1 260px' }}>
              <Search size={16} className="input-icon" />
              <input className="form-control" placeholder="Search by name, designation, or specialization..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className="form-control" style={{ maxWidth: 260 }} value={deptId} onChange={(e) => setDeptId(e.target.value)}>
              <option value="">All Departments</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>

          {loading ? (
            <div style={{ display: 'grid', placeItems: 'center', padding: '3rem' }}><div className="spinner" /></div>
          ) : (
            <div className="grid-3">
              {faculty.map((f) => (
                <div key={f.id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                  <div className="flex items-center gap-3">
                    <Avatar name={f.full_name} src={f.avatar_url} size={62} />
                    <div>
                      <h3 style={{ fontSize: '1.08rem', margin: 0 }}>{f.full_name}</h3>
                      <div className="text-xs fw-600" style={{ color: 'var(--royal-600)' }}>{f.designation}</div>
                      <div className="text-xs text-muted">{f.department_name}</div>
                    </div>
                  </div>
                  <div className="text-sm fw-600">{f.qualification}</div>
                  <p className="text-sm mb-0" style={{ flex: 1 }}>{f.bio || f.specialization}</p>
                  <div className="text-xs text-muted" style={{ display: 'grid', gap: '0.3rem', paddingTop: '0.7rem', borderTop: '1px solid var(--border-color)' }}>
                    <span className="flex items-center gap-1"><Mail size={13} /> {f.email}</span>
                    {f.office_room && <span className="flex items-center gap-1"><MapPin size={13} /> Room {f.office_room} · {f.experience_years} yrs exp.</span>}
                    {f.office_hours && <span className="flex items-center gap-1"><Clock size={13} /> {f.office_hours}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
