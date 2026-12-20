import { useEffect, useState } from 'react';
import { Clock, MapPin, User } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function StudentTimetable() {
  const { user } = useAuth();
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const id = user?.student_profile_id || user?.id;
    api.get(`/students/${id}/timetable`).then((r) => setSlots(r.data)).finally(() => setLoading(false));
  }, [user]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Class Timetable</h1>
          <p>Weekly schedule for Semester {user?.current_semester} · Section {user?.section || 'A'}</p>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'grid', placeItems: 'center', padding: '3rem' }}><div className="spinner" /></div>
      ) : (
        <div className="grid-2">
          {DAYS.filter((day) => slots.some((s) => s.day_of_week === day)).map((day) => (
            <div key={day} className="card">
              <h3 style={{ color: 'var(--royal-700)', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '0.85rem' }}>
                {day}
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                {slots.filter((s) => s.day_of_week === day).map((s) => (
                  <div key={s.id} style={{ padding: '0.75rem 0.9rem', background: 'var(--bg-subtle)', borderRadius: 10, borderLeft: '4px solid var(--royal-600)' }}>
                    <div className="flex justify-between items-center gap-2">
                      <span className="fw-600 text-sm">{s.subject_code} · {s.subject_name}</span>
                      <span className="badge badge-info flex items-center gap-1"><Clock size={12} /> {s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)}</span>
                    </div>
                    <div className="text-xs text-muted flex gap-3 mt-1">
                      <span className="flex items-center gap-1"><User size={12} /> {s.faculty_name || 'TBA'}</span>
                      <span className="flex items-center gap-1"><MapPin size={12} /> {s.room}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {slots.length === 0 && <div className="card">No timetable slots published for your semester yet.</div>}
        </div>
      )}
    </div>
  );
}
