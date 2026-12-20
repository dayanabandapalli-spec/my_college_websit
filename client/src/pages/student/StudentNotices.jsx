import { useEffect, useState } from 'react';
import { Pin, Calendar } from 'lucide-react';
import api, { formatDate } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export default function StudentNotices() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/students/me/notices').then((r) => setNotices(r.data)).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>College Notices</h1>
          <p>Official circulars and announcements for students.</p>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'grid', placeItems: 'center', padding: '3rem' }}><div className="spinner" /></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {notices.map((n) => (
            <div key={n.id} className="card">
              <div className="flex items-center justify-between flex-wrap gap-2 mb-1">
                <div className="flex gap-2 items-center">
                  <StatusBadge status="enrolled" label={n.category} />
                  {n.is_pinned && <span className="badge badge-warning"><Pin size={12} /> Pinned</span>}
                </div>
                <span className="text-xs text-muted flex items-center gap-1"><Calendar size={13} /> {formatDate(n.created_at)}</span>
              </div>
              <h3 style={{ fontSize: '1.12rem' }}>{n.title}</h3>
              <p className="text-sm mb-0">{n.content}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
