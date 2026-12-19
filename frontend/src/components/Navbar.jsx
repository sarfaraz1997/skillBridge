import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Bell,
  Compass,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  User,
  X,
  HelpCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Avatar } from './ui';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, unreadNotifications, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/');
  };

  const closeMenu = () => setMenuOpen(false);

  const authLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/discover', label: 'Discover', icon: Compass },
    { to: '/my-skills', label: 'My Skills', icon: Sparkles },
    { to: '/requests', label: 'Requests', icon: ArrowLeftRight },
    { to: '/messages', label: 'Messages', icon: MessageSquare },
    { to: '/projects', label: 'Projects', icon: FolderKanban },
  ];

  return (
    <header className="navbar">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <div className="container navbar-inner">
        <Link to={isAuthenticated ? '/dashboard' : '/'} className="brand-link" onClick={closeMenu}>
          <span className="brand-mark" aria-hidden="true">
            <ArrowLeftRight size={18} strokeWidth={2.4} />
          </span>
          <span>SkillBridge</span>
        </Link>

        {/* Primary Desktop Navigation (SRS 5.0) */}
        <nav className="nav-links" aria-label="Primary navigation">
          {!isAuthenticated ? (
            <>
              <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Home
              </NavLink>
              <NavLink to="/discover" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Compass size={15} aria-hidden="true" />
                Discover
              </NavLink>
              <NavLink to="/help" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <HelpCircle size={15} aria-hidden="true" />
                Help Guide
              </NavLink>
            </>
          ) : (
            <>
              {authLinks.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <Icon size={15} aria-hidden="true" />
                  {label}
                </NavLink>
              ))}
              {isAdmin && (
                <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <ShieldCheck size={15} aria-hidden="true" />
                  Admin
                </NavLink>
              )}
            </>
          )}
        </nav>

        <div className="nav-actions">
          {!isAuthenticated ? (
            <div className="flex items-center gap-2 desktop-only">
              <Link to="/login" className="btn btn-ghost">
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary">
                Register
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2 desktop-only">
              <Link
                to="/notifications"
                className="icon-btn"
                aria-label={`Notifications${unreadNotifications > 0 ? `, ${unreadNotifications} unread` : ''}`}
              >
                <Bell size={19} aria-hidden="true" />
                {unreadNotifications > 0 && (
                  <span className="nav-badge-count">{unreadNotifications > 9 ? '9+' : unreadNotifications}</span>
                )}
              </Link>
              <Link to="/profile" className="nav-link" style={{ padding: '4px 8px' }}>
                <Avatar name={user?.name} src={user?.avatarUrl} size={30} />
                <span style={{ maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {user?.name?.split(' ')[0]}
                </span>
              </Link>
              <button
                type="button"
                className="icon-btn"
                onClick={handleLogout}
                title="Log out"
                aria-label="Log out"
              >
                <LogOut size={18} aria-hidden="true" />
              </button>
            </div>
          )}

          <button
            type="button"
            className="icon-btn mobile-toggle"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <div className={`mobile-drawer ${menuOpen ? 'open' : ''}`}>
        <nav className="mobile-drawer-links" aria-label="Mobile navigation">
          {!isAuthenticated ? (
            <>
              <NavLink to="/" end className="nav-link" onClick={closeMenu}>Home</NavLink>
              <NavLink to="/discover" className="nav-link" onClick={closeMenu}>Discover Skills</NavLink>
              <NavLink to="/help" className="nav-link" onClick={closeMenu}>Help Guide</NavLink>
              <hr className="divider" style={{ margin: '8px 0' }} />
              <div className="flex gap-2">
                <Link to="/login" className="btn btn-secondary btn-block" onClick={closeMenu}>Log in</Link>
                <Link to="/register" className="btn btn-primary btn-block" onClick={closeMenu}>Register</Link>
              </div>
            </>
          ) : (
            <>
              {authLinks.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} className="nav-link" onClick={closeMenu}>
                  <Icon size={16} aria-hidden="true" />
                  {label}
                </NavLink>
              ))}
              <NavLink to="/notifications" className="nav-link" onClick={closeMenu}>
                <Bell size={16} aria-hidden="true" />
                Notifications
                {unreadNotifications > 0 && <span className="nav-badge-count">{unreadNotifications}</span>}
              </NavLink>
              <NavLink to="/profile" className="nav-link" onClick={closeMenu}>
                <User size={16} aria-hidden="true" />
                Profile & Privacy
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className="nav-link" onClick={closeMenu}>
                  <ShieldCheck size={16} aria-hidden="true" />
                  Admin Console
                </NavLink>
              )}
              <hr className="divider" style={{ margin: '8px 0' }} />
              <button type="button" className="btn btn-secondary btn-block" onClick={handleLogout}>
                <LogOut size={16} aria-hidden="true" />
                Log out
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
