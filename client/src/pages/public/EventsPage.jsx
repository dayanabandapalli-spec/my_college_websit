import { useEffect, useState } from 'react';
import { Calendar, MapPin, Users } from 'lucide-react';
import api, { formatDateTime } from '../../services/api';

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/public/events').then((r) => setEvents(r.data)).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-banner">
        <div className="container">
          <span className="section-kicker" style={{ color: '#93c5fd' }}>Campus Calendar</span>
          <h1>Events & Symposia</h1>
          <p>Workshops, hackathons, guest lectures, and cultural showcases hosted across My College.</p>
        </div>
      </div>

      <section className="section">
        <div className="container">
          {loading ? (
            <div style={{ display: 'grid', placeItems: 'center', padding: '3rem' }}><div className="spinner" /></div>
          ) : (
            <div className="grid-2">
              {events.map((ev) => (
                <div key={ev.id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <div className="flex items-center justify-between">
                    <span className="badge badge-info">{ev.category}</span>
                    {ev.is_featured && <span className="badge badge-warning">Featured</span>}
                  </div>
                  <h3>{ev.title}</h3>
                  <p className="text-sm" style={{ flex: 1 }}>{ev.description}</p>
                  <div className="text-xs text-muted" style={{ display: 'grid', gap: '0.35rem', paddingTop: '0.7rem', borderTop: '1px solid var(--border-color)' }}>
                    <span className="flex items-center gap-1"><Calendar size={14} color="var(--royal-600)" /> {formatDateTime(ev.event_date)}</span>
                    <span className="flex items-center gap-1"><MapPin size={14} color="var(--royal-600)" /> {ev.venue}</span>
                    {ev.organizer && <span className="flex items-center gap-1"><Users size={14} color="var(--royal-600)" /> Organized by {ev.organizer}</span>}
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
