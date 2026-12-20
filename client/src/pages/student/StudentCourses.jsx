import { useEffect, useState } from 'react';
import { BookOpen, User, MapPin, Clock } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function StudentCourses() {
  const { user } = useAuth();
  const [data, setData] = useState({ course: '', branch: '', subjects: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const id = user?.student_profile_id || user?.id;
    api.get(`/students/${id}/courses`).then((r) => setData(r.data)).finally(() => setLoading(false));
  }, [user]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My Courses & Subjects</h1>
          <p>{data.course || 'Program'} {data.branch ? `· ${data.branch}` : ''}</p>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'grid', placeItems: 'center', padding: '3rem' }}><div className="spinner" /></div>
      ) : data.subjects.length === 0 ? (
        <div className="card">No enrolled subjects yet. Contact your academic advisor or administrator.</div>
      ) : (
        <div className="grid-2">
          {data.subjects.map((s) => (
            <div key={s.subject_id} className="card card-hover">
              <div className="flex items-center justify-between mb-1">
                <span className="badge badge-info">{s.code}</span>
                <span className="badge badge-neutral">{s.credits} Credits · {s.subject_type}</span>
              </div>
              <h3 className="flex items-center gap-2"><BookOpen size={18} color="var(--royal-600)" /> {s.name}</h3>
              <p className="text-sm">{s.description || 'Core curriculum subject.'}</p>
              <div className="text-xs text-muted" style={{ display: 'grid', gap: '0.3rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.7rem' }}>
                <span className="flex items-center gap-1"><User size={13} /> Faculty: {s.faculty_name || 'TBA'}</span>
                {s.office_room && <span className="flex items-center gap-1"><MapPin size={13} /> Room {s.office_room}</span>}
                {s.office_hours && <span className="flex items-center gap-1"><Clock size={13} /> {s.office_hours}</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
