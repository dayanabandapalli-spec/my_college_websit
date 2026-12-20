import { Award, Target, Eye, ShieldCheck, Globe, BookOpen } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AboutPage() {
  return (
    <div>
      <div className="page-banner">
        <div className="container">
          <span className="section-kicker" style={{ color: '#93c5fd' }}>About My College</span>
          <h1>Heritage, Innovation & Student Success</h1>
          <p>Discover the mission, leadership principles, and modern learning environment powering My College since 1995.</p>
        </div>
      </div>

      <section className="section">
        <div className="container grid-2" style={{ gap: '2.5rem', alignItems: 'center' }}>
          <div>
            <h2>Building Future-Ready Graduates</h2>
            <p>
              My College was founded with a singular belief: higher education should unite deep
              theoretical mastery with applied creativity and ethical responsibility. Over three decades,
              we have grown into a multidisciplinary campus spanning Computer Science, AI & Data Science,
              Electronics, Mechanical Engineering, and Business Administration.
            </p>
            <p>
              Our fully integrated digital campus portal connects students, faculty, and administrators
              through transparent attendance tracking, published examination analytics, structured fee
              ledgers, and private Campus Connect mentoring.
            </p>
            <div className="flex gap-2 mt-2">
              <Link to="/admissions" className="btn btn-primary">Apply Now</Link>
              <Link to="/courses" className="btn btn-outline">View Programs</Link>
            </div>
          </div>
          <img
            src="/images/campus-hero.jpg"
            alt="My College architecture"
            style={{ width: '100%', height: 340, objectFit: 'cover', borderRadius: 'var(--radius-xl)', boxShadow: 'var(--shadow-md)' }}
          />
        </div>
      </section>

      <section className="section section-alt">
        <div className="container grid-3">
          {[
            { icon: Target, title: 'Our Mission', text: 'To cultivate skilled, compassionate professionals through experiential teaching, mentorship, and cutting-edge research.' },
            { icon: Eye, title: 'Our Vision', text: 'To stand as a benchmark academic institution recognized for student outcomes, digital innovation, and global impact.' },
            { icon: Award, title: 'Accreditation', text: 'Nationally accredited programs reviewed annually with industry advisory boards to guarantee modern curriculum rigor.' },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="card">
              <div className="stat-icon mb-2" style={{ background: 'var(--royal-50)', color: 'var(--royal-600)' }}>
                <Icon size={22} />
              </div>
              <h3>{title}</h3>
              <p className="mb-0">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="section-kicker">Core Values</span>
            <h2>What Defines Our Campus</h2>
          </div>
          <div className="grid-3">
            {[
              { icon: ShieldCheck, title: 'Academic Integrity', desc: 'Transparent grading, ethical research standards, and merit-based recognition.' },
              { icon: Globe, title: 'Global Perspective', desc: 'Exchange partnerships, open-source initiatives, and international conferences.' },
              { icon: BookOpen, title: 'Lifelong Learning', desc: 'Interdisciplinary electives, hands-on labs, and dedicated career coaching.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="card card-hover">
                <Icon size={24} color="var(--royal-600)" className="mb-2" />
                <h4>{title}</h4>
                <p className="text-sm mb-0">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
