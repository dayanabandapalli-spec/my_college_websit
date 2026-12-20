import { useEffect, useState } from 'react';
import { Clock, MapPin } from 'lucide-react';
import api from '../../services/api';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function FacultyTimetable() {
  const [slots, setSlots] = useState([]);
  useEffect(() => { api.get('/faculty/me/timetable').then((r) => setSlots(r.data)); }, []);

  return (
    <div>
      <div className="page-header"><div><h1>Teaching Timetable</h1><p>Your weekly lecture and laboratory schedule.</p></div></div>
      <div className="grid-2">
        {DAYS.filter((day) => slots.some((s) => s.day_of_week === day)).map((day) => (
          <div key={day} className="card">
            <h3 style={{ color: 'var(--royal-700)', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>{day}</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', marginTop: '0.8rem' }}>
              {slots.filter((s) => s.day_of_week === day).map((s) => (
                <div key={s.id} style={{ padding: '0.75rem', background: 'var(--bg-subtle)', borderRadius: 10, borderLeft: '4px solid var(--royal-600)' }}>
                  <div className="flex justify-between items-center">
                    <span className="fw-600 text-sm">{s.subject_code} · {s.subject_name}</span>
                    <span className="badge badge-info"><Clock size={12} /> {s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)}</span>
                  </div>
                  <div className="text-xs text-muted mt-1 flex gap-3">
                    <span>{s.course_name} (Sem {s.semester}-{s.section})</span>
                    <span className="flex items-center gap-1"><MapPin size={12} /> {s.room}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
        {slots.length === 0 && <div className="card">No classes scheduled yet.</div>}
      </div>
    </div>
  );
}
