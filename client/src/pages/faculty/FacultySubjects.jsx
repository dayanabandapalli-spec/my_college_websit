import { useEffect, useState } from 'react';
import { BookOpen, Users } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function FacultySubjects() {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const id = user?.faculty_profile_id || user?.id;
    api.get(`/faculty/${id}/classes`).then((r) => setClasses(r.data)).finally(() => setLoading(false));
  }, [user]);

  return (
    <div>
      <div className="page-header"><div><h1>Assigned Subjects & Classes</h1><p>Subjects currently assigned to your teaching load.</p></div></div>
      {loading ? <div style={{ display: 'grid', placeItems: 'center', padding: '3rem' }}><div className="spinner" /></div> : (
        <div className="grid-2">
          {classes.map((s) => (
            <div key={s.id} className="card card-hover">
              <div className="flex items-center justify-between mb-1">
                <span className="badge badge-info">{s.code}</span>
                <span className="badge badge-neutral">{s.credits} Credits · {s.subject_type}</span>
              </div>
              <h3 className="flex items-center gap-2"><BookOpen size={18} color="var(--royal-600)" /> {s.name}</h3>
              <div className="text-sm text-muted mb-2">{s.course_name} · Semester {s.semester} · Section {s.section}</div>
              <div className="text-sm flex items-center gap-1 fw-600" style={{ color: 'var(--royal-600)' }}>
                <Users size={15} /> {s.student_count} Enrolled Students
              </div>
            </div>
          ))}
          {classes.length === 0 && <div className="card">No subjects assigned yet.</div>}
        </div>
      )}
    </div>
  );
}
