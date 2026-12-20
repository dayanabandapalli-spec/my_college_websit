import { useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  Menu, X, PanelLeftClose, PanelLeftOpen, Sun, Moon, LogOut, Bell, Search,
} from 'lucide-react';
import Logo from '../components/Logo';
import Avatar from '../components/Avatar';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

export default function DashboardLayout({ navItems, roleLabel }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.info('You have been logged out.');
    navigate('/login');
  };

  return (
    <div className="dash-shell">
      <div
        className={`sidebar-overlay${mobileOpen ? ' show' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside className={`sidebar${collapsed ? ' collapsed' : ''}${mobileOpen ? ' mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <Link to="/" style={{ overflow: 'hidden' }}>
            {collapsed ? (
              <div
                style={{
                  width: 38, height: 38, borderRadius: 10,
                  background: 'linear-gradient(135deg, #2563eb, #1e3a8a)',
                  display: 'grid', placeItems: 'center', color: '#fff', fontWeight: 800,
                }}
              >
                M
              </div>
            ) : (
              <Logo light size="sm" />
            )}
          </Link>
          <button
            className="btn btn-ghost btn-icon mobile-menu-btn"
            style={{ color: '#cbd5e1' }}
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label={`${roleLabel} navigation`}>
          {!collapsed && (
            <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: '#64748b', padding: '0.4rem 0.85rem' }}>
              {roleLabel}
            </div>
          )}
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
              title={collapsed ? label : undefined}
            >
              <Icon size={18} style={{ flexShrink: 0 }} />
              <span className="sidebar-label">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button className="sidebar-link" onClick={handleLogout} title="Logout">
            <LogOut size={18} style={{ flexShrink: 0 }} />
            <span className="sidebar-label">Logout</span>
          </button>
        </div>
      </aside>

      <div className={`dash-main${collapsed ? ' expanded' : ''}`}>
        <header className="topbar">
          <div className="flex items-center gap-2">
            <button
              className="btn btn-ghost btn-icon mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <button
              className="btn btn-ghost btn-icon"
              onClick={() => setCollapsed((c) => !c)}
              aria-label="Collapse sidebar"
              title="Toggle sidebar"
              style={{ display: 'inline-flex' }}
            >
              {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
            </button>
            <div className="input-icon-wrap" style={{ width: 240, display: 'none' }}>
              <Search size={15} className="input-icon" />
              <input
                className="form-control"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Quick search..."
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button className="btn btn-ghost btn-icon" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <Link
              to={user?.role === 'admin' ? '/admin/notices' : user?.role === 'faculty' ? '/faculty/notices' : '/student/notices'}
              className="btn btn-ghost btn-icon"
              aria-label="Notices"
              title="Notices"
            >
              <Bell size={18} />
            </Link>
            <div className="flex items-center gap-2" style={{ paddingLeft: '0.5rem', borderLeft: '1px solid var(--border-color)' }}>
              <Avatar name={user?.full_name} src={user?.avatar_url} size={36} />
              <div style={{ lineHeight: 1.2 }}>
                <div className="fw-600 text-sm" style={{ color: 'var(--text-primary)' }}>{user?.full_name}</div>
                <div className="text-xs text-muted" style={{ textTransform: 'capitalize' }}>{user?.role}</div>
              </div>
            </div>
          </div>
        </header>

        <main className="dash-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
