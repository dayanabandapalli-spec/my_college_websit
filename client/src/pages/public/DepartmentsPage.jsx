import { useEffect, useState } from 'react';
import { Building2, Mail, Phone, Users, BookOpen } from 'lucide-react';
import api from '../../services/api';

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/public/departments').then((r) => setDepartments(r.data)).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-banner">
        <div className="container">
          <span className="section-kicker" style={{ color: '#93c5fd' }}>Academic Structure</span>
          <h1>Our Departments</h1>
          <p>Explore specialized academic departments leading research, innovation, and industry partnerships.</p>
        </div>
      </div>

      <section className="section">
        <div className="container">
          {loading ? (
            <div style={{ display: 'grid', placeItems: 'center', padding: '3rem' }}><div className="spinner" /></div>
          ) : (
            <div className="grid-2">
              {departments.map((d) => (
                <div key={d.id} className="card card-hover">
                  <div className="flex items-center justify-between mb-2">
                    <span className="badge badge-info">{d.code}</span>
                    {d.established_year && <span className="text-xs text-muted">Est. {d.established_year}</span>}
                  </div>
                  <h3>{d.name}</h3>
                  <p className="text-sm">{d.description}</p>
                  <div className="grid-2 text-sm mt-2" style={{ gap: '0.5rem', padding: '0.85rem', background: 'var(--bg-subtle)', borderRadius: 10 }}>
                    <span className="flex items-center gap-1"><Users size={15} color="var(--royal-600)" /> {d.faculty_count} Faculty</span>
                    <span className="flex items-center gap-1"><BookOpen size={15} color="var(--royal-600)" /> {d.course_count} Courses</span>
                    <span className="flex items-center gap-1"><Building2 size={15} color="var(--royal-600)" /> {d.building || 'Main Campus'}</span>
                    <span><strong>HOD:</strong> {d.head_name || '—'}</span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-muted mt-2">
                    {d.email && <span className="flex items-center gap-1"><Mail size={13} /> {d.email}</span>}
                    {d.phone && <span className="flex items-center gap-1"><Phone size={13} /> {d.phone}</span>}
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
