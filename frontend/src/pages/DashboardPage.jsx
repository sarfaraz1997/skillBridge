import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  FolderKanban,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Avatar, Spinner, StatusBadge } from '../components/ui';

export function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    skills: [],
    matches: [],
    exchanges: [],
    projects: [],
    conversations: [],
  });

  useEffect(() => {
    Promise.all([
      api.get('/skills/mine').catch(() => ({ data: { skills: [] } })),
      api.get('/matches?limit=4').catch(() => ({ data: { matches: [] } })),
      api.get('/exchanges').catch(() => ({ data: { exchanges: [] } })),
      api.get('/projects?scope=mine').catch(() => ({ data: { projects: [] } })),
      api.get('/conversations').catch(() => ({ data: { conversations: [] } })),
    ]).then(([skillsRes, matchesRes, exRes, projRes, convRes]) => {
      setData({
        skills: skillsRes.data?.skills || [],
        matches: matchesRes.data?.matches || [],
        exchanges: exRes.data?.exchanges || [],
        projects: projRes.data?.projects || [],
        conversations: convRes.data?.conversations || [],
      });
      setLoading(false);
    });
  }, []);

  if (loading) return <Spinner label="Loading your SkillBridge dashboard..." />;

  const teachCount = data.skills.filter((s) => s.kind === 'teach').length;
  const learnCount = data.skills.filter((s) => s.kind === 'learn').length;
  const pendingCount = data.exchanges.filter((e) => e.status === 'pending').length;
  const unreadMessages = data.conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1>Welcome back, {user?.name?.split(' ')[0]}</h1>
          <p className="page-header-subtitle">
            Here is a snapshot of your skills, reciprocal partner matches, active exchanges, and collaborations.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link to="/my-skills" className="btn btn-secondary">
            Manage Skills
          </Link>
          <Link to="/discover" className="btn btn-primary">
            Discover Partners
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-4 mb-6">
        <div className="stat-card">
          <div>
            <div className="stat-value">{teachCount} / {learnCount}</div>
            <div className="stat-label">Teach / Learn Skills</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--color-teal-soft)', color: 'var(--color-teal)' }}>
            <BookOpen size={22} aria-hidden="true" />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-value">{pendingCount}</div>
            <div className="stat-label">Pending Requests</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--color-amber-soft)', color: 'var(--color-amber)' }}>
            <ArrowLeftRight size={22} aria-hidden="true" />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-value">{unreadMessages}</div>
            <div className="stat-label">Unread Messages</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}>
            <MessageSquare size={22} aria-hidden="true" />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-value">{data.projects.length}</div>
            <div className="stat-label">Active Projects</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--color-slate-soft)', color: 'var(--color-slate-text)' }}>
            <FolderKanban size={22} aria-hidden="true" />
          </div>
        </div>
      </div>

      <div className="split-layout">
        {/* Left: Suggested Matches */}
        <div className="flex flex-col gap-6">
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles size={18} color="var(--color-primary)" aria-hidden="true" />
                <h2>Top Suggested Matches</h2>
              </div>
              <Link to="/discover" className="text-sm font-semibold">Explore all →</Link>
            </div>

            {data.matches.length === 0 ? (
              <div className="card-subtle" style={{ textAlign: 'center', padding: 24 }}>
                <p className="text-sm text-muted">
                  Add teachable skills and learning goals to unlock deterministic match suggestions.
                </p>
                <Link to="/my-skills" className="btn btn-primary btn-sm mt-3">
                  Add My Skills
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {data.matches.map((m) => (
                  <div key={m.partner._id} className="card-subtle flex items-start justify-between gap-3 flex-wrap">
                    <div className="flex items-start gap-3" style={{ flex: 1, minWidth: 220 }}>
                      <Avatar name={m.partner.name} src={m.partner.avatarUrl} size={40} />
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Link to={`/members/${m.partner._id}`} className="font-bold" style={{ color: 'var(--color-text)' }}>
                            {m.partner.name}
                          </Link>
                          {m.isReciprocal && <span className="badge badge-teal">Reciprocal</span>}
                        </div>
                        <p className="text-xs text-muted mt-1">{m.reasons[0]}</p>
                      </div>
                    </div>
                    <Link to={`/members/${m.partner._id}`} className="btn btn-secondary btn-sm">
                      View <ArrowRight size={13} aria-hidden="true" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2>Recent Exchanges</h2>
              <Link to="/requests" className="text-sm font-semibold">Manage all →</Link>
            </div>
            {data.exchanges.length === 0 ? (
              <p className="text-sm text-muted">No exchange requests yet. Visit Discover to request your first exchange!</p>
            ) : (
              <div className="flex flex-col gap-3">
                {data.exchanges.slice(0, 4).map((ex) => {
                  const isSent = String(ex.requesterId?._id) === String(user?._id);
                  const partner = isSent ? ex.recipientId : ex.requesterId;
                  return (
                    <div key={ex._id} className="card-subtle flex items-center justify-between gap-3 flex-wrap">
                      <div>
                        <div className="font-semibold text-sm">
                          {ex.skillId?.title || 'Skill Exchange'}
                        </div>
                        <div className="text-xs text-muted mt-1">
                          {isSent ? `Sent to ${partner?.name}` : `From ${partner?.name}`}
                        </div>
                      </div>
                      <StatusBadge status={ex.status} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Quick Actions & Projects */}
        <div className="flex flex-col gap-6">
          <div className="card">
            <h3 className="mb-3">Quick Actions</h3>
            <div className="flex flex-col gap-2">
              <Link to="/my-skills" className="btn btn-secondary btn-block" style={{ justifyContent: 'flex-start' }}>
                <Sparkles size={16} aria-hidden="true" /> Add Teach / Learn Skill
              </Link>
              <Link to="/requests" className="btn btn-secondary btn-block" style={{ justifyContent: 'flex-start' }}>
                <ArrowLeftRight size={16} aria-hidden="true" /> Review Exchange Requests
              </Link>
              <Link to="/messages" className="btn btn-secondary btn-block" style={{ justifyContent: 'flex-start' }}>
                <MessageSquare size={16} aria-hidden="true" /> Open Messages
              </Link>
              <Link to="/projects" className="btn btn-secondary btn-block" style={{ justifyContent: 'flex-start' }}>
                <FolderKanban size={16} aria-hidden="true" /> Start Collaborative Project
              </Link>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <h3>Your Projects</h3>
              <Link to="/projects" className="text-xs font-semibold">View all →</Link>
            </div>
            {data.projects.length === 0 ? (
              <p className="text-sm text-muted">No active projects yet. Team up with an exchange partner to build something real.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {data.projects.slice(0, 3).map((proj) => (
                  <Link
                    key={proj._id}
                    to={`/projects/${proj._id}`}
                    className="card-subtle"
                    style={{ color: 'var(--color-text)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm">{proj.title}</span>
                      <span className="text-xs font-semibold text-muted">{proj.progress}%</span>
                    </div>
                    <div className="progress-track mt-2">
                      <div className="progress-fill" style={{ width: `${proj.progress}%` }} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
