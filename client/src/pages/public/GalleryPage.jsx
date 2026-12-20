import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function GalleryPage() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/public/gallery').then((r) => setItems(r.data)).finally(() => setLoading(false));
  }, []);

  const categories = ['All', ...new Set(items.map((i) => i.category))];
  const visible = filter === 'All' ? items : items.filter((i) => i.category === filter);

  return (
    <div>
      <div className="page-banner">
        <div className="container">
          <span className="section-kicker" style={{ color: '#93c5fd' }}>Visual Tour</span>
          <h1>Campus Gallery</h1>
          <p>Take a glimpse inside our lecture halls, innovation labs, libraries, and student spaces.</p>
        </div>
      </div>

      <section className="section">
        <div className="container">
          <div className="flex flex-wrap gap-2 mb-3">
            {categories.map((c) => (
              <button key={c} className={`btn btn-sm ${filter === c ? 'btn-primary' : 'btn-outline'}`} onClick={() => setFilter(c)}>
                {c}
              </button>
            ))}
          </div>
          {loading ? (
            <div style={{ display: 'grid', placeItems: 'center', padding: '3rem' }}><div className="spinner" /></div>
          ) : (
            <div className="grid-3">
              {visible.map((item) => (
                <div key={item.id} className="card card-hover" style={{ padding: 0, overflow: 'hidden' }}>
                  <img src={item.image_url} alt={item.title} style={{ width: '100%', height: 240, objectFit: 'cover' }} />
                  <div style={{ padding: '1rem 1.2rem' }}>
                    <span className="badge badge-info">{item.category}</span>
                    <h4 className="mt-1 mb-1">{item.title}</h4>
                    <p className="text-sm mb-0">{item.caption}</p>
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
