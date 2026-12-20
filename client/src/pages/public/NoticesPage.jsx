import { useEffect, useState } from 'react';
import { Pin, Calendar } from 'lucide-react';
import api, { formatDate } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

const CATEGORIES = ['All', 'General', 'Academic', 'Examination', 'Event', 'Placement', 'Urgent'];

export default function NoticesPage() {
  const [notices, setNotices] = useState([]);
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get('/public/notices', { params: { category } })
      .then((r) => setNotices(r.data))
      .finally(() => setLoading(false));
  }, [category]);

  return (
    <div>
      <div className="page-banner">
        <div className="container">
          <span className="section-kicker" style={{ color: '#93c5fd' }}>Campus Updates</span>
          <h1>Notices & Announcements</h1>
          <p>Stay informed about admissions, examinations, events, and academic circulars.</p>
        </div>
      </div>

      <section className="section">
        <div className="container">
          <div className="flex flex-wrap gap-2 mb-3">
            {CATEGORIES.map((c) => (
              <button key={c} className={`btn btn-sm ${category === c ? 'btn-primary' : 'btn-outline'}`} onClick={() => setCategory(c)}>
                {c}
              </button>
            ))}
          </div>

          {loading ? (
            <div style={{ display: 'grid', placeItems: 'center', padding: '3rem' }}><div className="spinner" /></div>
          ) : notices.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>No notices found in this category.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {notices.map((n) => (
                <article key={n.id} className="card card-hover">
                  <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <StatusBadge status="enrolled" label={n.category} />
                      {n.is_pinned && <span className="badge badge-warning"><Pin size={12} /> Pinned</span>}
                    </div>
                    <span className="text-xs text-muted flex items-center gap-1"><Calendar size={13} /> {formatDate(n.created_at)}</span>
                  </div>
                  <h3 style={{ fontSize: '1.2rem' }}>{n.title}</h3>
                  <p className="mb-1">{n.content}</p>
                  {n.author_name && <div className="text-xs text-muted">Posted by {n.author_name}</div>}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
