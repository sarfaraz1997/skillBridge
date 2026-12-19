import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Flag,
  FolderKanban,
  Layers,
  Plus,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Modal, Spinner, StatusBadge } from '../components/ui';

export function AdminPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [categories, setCategories] = useState([]);
  const [reports, setReports] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [catForm, setCatForm] = useState({ name: '', description: '' });

  const [suspendTarget, setSuspendTarget] = useState(null);
  const [suspendReason, setSuspendReason] = useState('');

  const [reportTarget, setReportTarget] = useState(null);
  const [reportForm, setReportForm] = useState({
    status: 'resolved',
    moderationAction: 'none',
    resolutionNote: '',
  });

  const loadTab = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'overview') {
        const res = await api.get('/admin/stats');
        setStats(res.data);
      } else if (tab === 'users') {
        const res = await api.get(`/admin/users?q=${encodeURIComponent(userSearch)}`);
        setUsers(res.data?.users || []);
      } else if (tab === 'categories') {
        const res = await api.get('/admin/categories');
        setCategories(res.data?.categories || []);
      } else if (tab === 'reports') {
        const res = await api.get('/admin/reports');
        setReports(res.data?.reports || []);
      } else if (tab === 'audit') {
        const res = await api.get('/admin/audit-logs');
        setAuditLogs(res.data?.logs || []);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [tab, userSearch, showToast]);

  useEffect(() => {
    loadTab();
  }, [loadTab]);

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/categories', catForm);
      showToast('Category created.', 'success');
      setCatModalOpen(false);
      setCatForm({ name: '', description: '' });
      loadTab();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleCategory = async (cat) => {
    try {
      await api.patch(`/admin/categories/${cat._id}`, { isActive: !cat.isActive });
      showToast(`Category ${cat.isActive ? 'deactivated' : 'activated'}.`, 'success');
      loadTab();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUserModeration = async (e) => {
    e.preventDefault();
    if (!suspendTarget) return;
    const nextStatus = suspendTarget.status === 'suspended' ? 'active' : 'suspended';
    try {
      await api.patch(`/admin/users/${suspendTarget._id}/status`, {
        status: nextStatus,
        reason: suspendReason,
      });
      showToast(`Account ${nextStatus === 'suspended' ? 'suspended' : 'reactivated'}.`, 'success');
      setSuspendTarget(null);
      setSuspendReason('');
      loadTab();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleResolveReport = async (e) => {
    e.preventDefault();
    if (!reportTarget) return;
    try {
      await api.patch(`/admin/reports/${reportTarget._id}`, reportForm);
      showToast('Report updated and recorded in audit log.', 'success');
      setReportTarget(null);
      loadTab();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <span className="badge badge-primary mb-2">
            <ShieldCheck size={12} aria-hidden="true" /> Restricted Administrator Console
          </span>
          <h1>Administration & Moderation</h1>
          <p className="page-header-subtitle">
            Monitor platform health, review reported content, manage skill categories, and track audited moderation actions.
          </p>
        </div>
      </div>

      <div className="tabs" role="tablist">
        {[
          { key: 'overview', label: 'Overview & Trends', icon: BarChart3 },
          { key: 'users', label: 'Users', icon: Users },
          { key: 'reports', label: 'Report Queue', icon: Flag },
          { key: 'categories', label: 'Categories', icon: Layers },
          { key: 'audit', label: 'Audit Logs', icon: Activity },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`tab-btn ${tab === key ? 'active' : ''}`}
            onClick={() => setTab(key)}
          >
            <Icon size={15} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner label="Loading administrative data..." />
      ) : tab === 'overview' && stats ? (
        <div>
          <div className="grid grid-4 mb-6">
            <div className="stat-card">
              <div>
                <div className="stat-value">{stats.overview.totalUsers}</div>
                <div className="stat-label">Registered Users</div>
              </div>
              <div className="stat-icon" style={{ background: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}>
                <Users size={22} aria-hidden="true" />
              </div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-value">{stats.overview.activeSkills}</div>
                <div className="stat-label">Active Skill Offers</div>
              </div>
              <div className="stat-icon" style={{ background: 'var(--color-teal-soft)', color: 'var(--color-teal)' }}>
                <Layers size={22} aria-hidden="true" />
              </div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-value">{stats.overview.exchanges.total}</div>
                <div className="stat-label">Total Exchanges</div>
              </div>
              <div className="stat-icon" style={{ background: 'var(--color-amber-soft)', color: 'var(--color-amber)' }}>
                <FolderKanban size={22} aria-hidden="true" />
              </div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-value">{stats.overview.openReports}</div>
                <div className="stat-label">Open Reports</div>
              </div>
              <div className="stat-icon" style={{ background: 'var(--color-rose-soft)', color: 'var(--color-rose)' }}>
                <Flag size={22} aria-hidden="true" />
              </div>
            </div>
          </div>

          <div className="split-layout">
            <div className="card">
              <h2 className="mb-4">6-Month Activity Trends</h2>
              <div style={{ width: '100%', height: 290 }}>
                <ResponsiveContainer>
                  <BarChart data={stats.trends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e6f0" />
                    <XAxis dataKey="month" fontSize={12} />
                    <YAxis allowDecimals={false} fontSize={12} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="users" name="New Users" fill="#3f38b6" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="exchanges" name="Exchanges" fill="#0f766e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <h3 className="mb-3">Recent Audit Activity</h3>
              <div className="flex flex-col gap-2">
                {stats.recentAuditLogs.length === 0 ? (
                  <p className="text-sm text-muted">No moderation actions recorded yet.</p>
                ) : (
                  stats.recentAuditLogs.map((log) => (
                    <div key={log._id} className="card-subtle" style={{ padding: '10px 12px' }}>
                      <div className="font-semibold text-xs">{log.action}</div>
                      <div className="text-xs text-muted mt-1">{log.reason || log.targetType}</div>
                      <div className="text-xs text-muted mt-1">{new Date(log.createdAt).toLocaleString()}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      ) : tab === 'users' ? (
        <div>
          <div className="flex gap-2 mb-4" style={{ maxWidth: 420 }}>
            <input
              type="search"
              className="form-input"
              placeholder="Search users by name, email, or country..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="font-semibold">{u.name}</td>
                    <td className="text-muted">{u.email}</td>
                    <td style={{ textTransform: 'capitalize' }}>{u.role}</td>
                    <td><StatusBadge status={u.status} /></td>
                    <td className="text-muted">{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td>
                      {u.role !== 'admin' && u.status !== 'deactivated' && (
                        <button
                          type="button"
                          className={`btn btn-sm ${u.status === 'suspended' ? 'btn-teal' : 'btn-danger'}`}
                          onClick={() => { setSuspendTarget(u); setSuspendReason(''); }}
                        >
                          {u.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'reports' ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Target</th>
                <th>Reason</th>
                <th>Details</th>
                <th>Status</th>
                <th>Submitted</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {reports.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center' }} className="text-muted">No reports submitted.</td></tr>
              ) : (
                reports.map((r) => (
                  <tr key={r._id}>
                    <td>
                      <div className="font-semibold">{r.targetSummary?.label || r.targetType}</div>
                      <div className="text-xs text-muted">{r.targetType} • {r.targetSummary?.detail || ''}</div>
                    </td>
                    <td style={{ textTransform: 'capitalize' }}>{r.reason.replace(/_/g, ' ')}</td>
                    <td style={{ maxWidth: 260 }} className="text-muted">{r.details || '—'}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td className="text-muted">{new Date(r.createdAt).toLocaleDateString()}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setReportTarget(r);
                          setReportForm({
                            status: r.status === 'open' ? 'resolved' : r.status,
                            moderationAction: 'none',
                            resolutionNote: r.resolutionNote || '',
                          });
                        }}
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : tab === 'categories' ? (
        <div>
          <div className="flex justify-end mb-4">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setCatModalOpen(true)}>
              <Plus size={14} aria-hidden="true" /> Add Category
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Slug</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat._id}>
                    <td className="font-semibold">{cat.name}</td>
                    <td><code>{cat.slug}</code></td>
                    <td className="text-muted">{cat.description || '—'}</td>
                    <td><StatusBadge status={cat.isActive ? 'active' : 'paused'} /></td>
                    <td>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleToggleCategory(cat)}>
                        {cat.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Actor</th>
                <th>Target</th>
                <th>Reason</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((log) => (
                <tr key={log._id}>
                  <td><code>{log.action}</code></td>
                  <td>{log.actorId?.name || 'System'}</td>
                  <td>{log.targetType}</td>
                  <td className="text-muted">{log.reason || '—'}</td>
                  <td className="text-muted">{new Date(log.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* New Category Modal */}
      <Modal
        isOpen={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title="Add Skill Category"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setCatModalOpen(false)}>Cancel</button>
            <button type="submit" form="cat-form" className="btn btn-primary">Create Category</button>
          </>
        }
      >
        <form id="cat-form" onSubmit={handleCreateCategory}>
          <div className="form-group">
            <label htmlFor="cat-name" className="form-label">Category name <span className="form-required">*</span></label>
            <input
              id="cat-name"
              className="form-input"
              required
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label htmlFor="cat-desc" className="form-label">Description</label>
            <textarea
              id="cat-desc"
              className="form-textarea"
              value={catForm.description}
              onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      {/* Suspend / Reactivate Modal */}
      <Modal
        isOpen={Boolean(suspendTarget)}
        onClose={() => setSuspendTarget(null)}
        title={suspendTarget?.status === 'suspended' ? 'Reactivate Account' : 'Suspend Account'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setSuspendTarget(null)}>Cancel</button>
            <button type="submit" form="mod-user-form" className="btn btn-danger">Confirm Action</button>
          </>
        }
      >
        <form id="mod-user-form" onSubmit={handleUserModeration}>
          <p className="text-sm mb-3">
            Recording moderation action for <strong>{suspendTarget?.name}</strong>. This reason will be stored in the audit log.
          </p>
          <div className="form-group">
            <label htmlFor="mod-reason" className="form-label">Reason <span className="form-required">*</span></label>
            <textarea
              id="mod-reason"
              className="form-textarea"
              required
              minLength={3}
              placeholder="Explain the policy reason for this action..."
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      {/* Review Report Modal */}
      <Modal
        isOpen={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        title="Review & Resolve Report"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setReportTarget(null)}>Cancel</button>
            <button type="submit" form="resolve-report-form" className="btn btn-primary">Save Decision</button>
          </>
        }
      >
        <form id="resolve-report-form" onSubmit={handleResolveReport}>
          <div className="form-group">
            <label htmlFor="rep-status" className="form-label">Report status</label>
            <select
              id="rep-status"
              className="form-select"
              value={reportForm.status}
              onChange={(e) => setReportForm({ ...reportForm, status: e.target.value })}
            >
              <option value="in_review">In Review</option>
              <option value="resolved">Resolved</option>
              <option value="dismissed">Dismissed</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="rep-action" className="form-label">Moderation action</label>
            <select
              id="rep-action"
              className="form-select"
              value={reportForm.moderationAction}
              onChange={(e) => setReportForm({ ...reportForm, moderationAction: e.target.value })}
            >
              <option value="none">No content/account action</option>
              <option value="hide_target">Hide reported content</option>
              <option value="restore_target">Restore reported content</option>
              <option value="suspend_owner">Suspend content owner account</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="rep-note" className="form-label">Resolution note</label>
            <textarea
              id="rep-note"
              className="form-textarea"
              placeholder="Document the reasoning for audit traceability."
              value={reportForm.resolutionNote}
              onChange={(e) => setReportForm({ ...reportForm, resolutionNote: e.target.value })}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
