import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Globe, Linkedin, Youtube, Instagram } from 'lucide-react';
import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo light />
            <p style={{ color: '#94a3b8', marginTop: '1rem', fontSize: '0.9rem', maxWidth: 320 }}>
              Empowering scholars, engineers, and future leaders through rigorous academics,
              cutting-edge research labs, and a connected campus community since 1995.
            </p>
            <div className="flex gap-2 mt-2">
              {[
                { Icon: Globe, label: 'Website' },
                { Icon: Linkedin, label: 'LinkedIn' },
                { Icon: Youtube, label: 'YouTube' },
                { Icon: Instagram, label: 'Instagram' },
              ].map(({ Icon, label }) => (
                <a
                  key={label}
                  href="#top"
                  aria-label={label}
                  style={{
                    width: 36, height: 36, borderRadius: 8,
                    background: 'rgba(255,255,255,0.08)', display: 'grid', placeItems: 'center', color: '#e2e8f0',
                  }}
                >
                  <Icon size={17} />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4>Academics</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.89rem' }}>
              <Link to="/departments">Departments</Link>
              <Link to="/courses">Courses & Programs</Link>
              <Link to="/faculty-directory">Faculty Directory</Link>
              <Link to="/admissions">Admissions</Link>
            </div>
          </div>

          <div>
            <h4>Campus Life</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.89rem' }}>
              <Link to="/about">About My College</Link>
              <Link to="/notices">Notices & Announcements</Link>
              <Link to="/events">Upcoming Events</Link>
              <Link to="/gallery">Campus Gallery</Link>
            </div>
          </div>

          <div>
            <h4>Contact Us</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.88rem', color: '#cbd5e1' }}>
              <span className="flex items-center gap-2"><MapPin size={16} color="#60a5fa" /> 120 University Avenue, Academic District</span>
              <span className="flex items-center gap-2"><Phone size={16} color="#60a5fa" /> +1 (555) 200-4400</span>
              <span className="flex items-center gap-2"><Mail size={16} color="#60a5fa" /> admissions@mycollege.edu</span>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} My College. All rights reserved.</span>
          <div className="flex gap-3">
            <Link to="/contact">Support</Link>
            <Link to="/login">Student Portal</Link>
            <Link to="/login">Faculty Portal</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
