import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Flag, Trash2, UserPlus, X } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar, ConfirmModal, Modal, Spinner, StatusBadge } from '../components/ui';
import { ReportModal } from '../components/ReportModal';

export function ProjectDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [myMembership, setMyMembership] = useState(null);
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [directory, setDirectory] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const loadProject = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/projects/${id}`);
      setProject(res.data.project);
      setMembers(res.data.members || []);
      setMyMembership(res.data.myMembership);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  const isOwner = myMembership?.role === 'owner' && myMembership?.invitationStatus === 'accepted';
  const isMember = myMembership?.invitationStatus === 'accepted';
  const hasPendingInvite = myMembership?.invitationStatus === 'pending';

  const handleToggleMilestone = async (idx) => {
    if (!isMember || !project) return;
    const nextMilestones = project.milestones.map((m, i) =>
      i === idx ? { title: m.title, isCompleted: !m.isCompleted } : { title: m.title, isCompleted: m.isCompleted }
    );
    try {
      await api.patch(`/projects/${id}`, { milestones: nextMilestones });
      showToast('Milestone progress saved.', 'success');
      loadProject();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleStatusChange = async (status) => {
    try {
      await api.patch(`/projects/${id}`, { status });
      showToast(`Project status updated to ${status}.`, 'success');
      loadProject();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRespondInvite = async (decision) => {
    try {
      await api.patch(`/projects/${id}/invitation`, { decision });
      showToast(decision === 'accept' ? 'Invitation accepted!' : 'Invitation declined.', 'success');
      loadProject();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const openInviteModal = async () => {
    setInviteOpen(true);
    try {
      const res = await api.get('/users');
      const existingIds = new Set(members.map((m) => String(m.user?._id)));
      const available = (res.data?.members || []).filter(
        (m) => !existingIds.has(String(m._id)) && String(m._id) !== String(user?._id)
      );
      setDirectory(available);
      setSelectedUserId(available[0]?._id || '');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    if (!selectedUserId) return;
    try {
      await api.post(`/projects/${id}/invite`, { userId: selectedUserId });
      showToast('Project invitation sent!', 'success');
      setInviteOpen(false);
      loadProject();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/projects/${id}`);
      showToast('Project deleted.', 'success');
      navigate('/projects', { replace: true });
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <Spinner label="Loading project workspace..." />;
  if (!project) {
    return (
      <div className="container page-section">
        <div className="alert alert-error">Project not found or unavailable.</div>
        <Link to="/projects" className="btn btn-secondary mt-4">Back to Projects</Link>
      </div>
    );
  }

  return (
    <div className="container page-section">
      <Link to="/projects" className="btn btn-ghost btn-sm mb-4">
        <ArrowLeft size={15} aria-hidden="true" /> Back to Projects
      </Link>

      {hasPendingInvite && (
        <div className="alert alert-info mb-6" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
          <span><strong>You have been invited to collaborate on this project!</strong> Would you like to join?</span>
          <div className="flex gap-2">
            <button type="button" className="btn btn-teal btn-sm" onClick={() => handleRespondInvite('accept')}>
              <Check size={14} aria-hidden="true" /> Accept
            </button>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => handleRespondInvite('decline')}>
              <X size={14} aria-hidden="true" /> Decline
            </button>
          </div>
        </div>
      )}

      <div className="page-header">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <StatusBadge status={project.status} />
            {project.categoryId && <span className="badge badge-slate">{project.categoryId.name}</span>}
          </div>
          <h1>{project.title}</h1>
          <p className="page-header-subtitle">{project.description}</p>
        </div>

        <div className="flex gap-2 flex-wrap items-center">
          {isMember && (
            <select
              aria-label="Update project status"
              className="form-select"
              style={{ width: 'auto' }}
              value={project.status}
              onChange={(e) => handleStatusChange(e.target.value)}
            >
              <option value="planning">Planning</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </select>
          )}
          {isOwner && (
            <>
              <button type="button" className="btn btn-primary btn-sm" onClick={openInviteModal}>
                <UserPlus size={14} aria-hidden="true" /> Invite Member
              </button>
              <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteOpen(true)}>
                <Trash2 size={14} aria-hidden="true" /> Delete
              </button>
            </>
          )}
          {!isOwner && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReportOpen(true)}>
              <Flag size={14} aria-hidden="true" /> Report
            </button>
          )}
        </div>
      </div>

      <div className="split-layout">
        <div className="flex flex-col gap-6">
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <h2>Progress & Milestones</h2>
              <span className="font-bold" style={{ color: 'var(--color-primary)' }}>{project.progress}%</span>
            </div>
            <div className="progress-track mb-4">
              <div className="progress-fill" style={{ width: `${project.progress}%` }} />
            </div>

            {project.milestones?.length === 0 ? (
              <p className="text-sm text-muted">No milestones recorded yet.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {project.milestones.map((m, idx) => (
                  <label key={m._id || idx} className="checkbox-label card-subtle" style={{ padding: '12px 14px' }}>
                    <input
                      type="checkbox"
                      checked={m.isCompleted}
                      disabled={!isMember}
                      onChange={() => handleToggleMilestone(idx)}
                    />
                    <span style={{ textDecoration: m.isCompleted ? 'line-through' : 'none', color: m.isCompleted ? 'var(--color-text-muted)' : 'var(--color-text)' }}>
                      {m.title}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h2 className="mb-3">Project Activity Log</h2>
            <div className="flex flex-col gap-2">
              {(project.activityLog || []).slice().reverse().map((act, i) => (
                <div key={i} className="flex items-start justify-between gap-2 text-sm" style={{ paddingBottom: 8, borderBottom: '1px solid var(--color-border)' }}>
                  <span>
                    <strong>{act.actorId?.name || 'Member'}:</strong> {act.action}
                  </span>
                  <span className="text-xs text-muted" style={{ whiteSpace: 'nowrap' }}>
                    {new Date(act.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="card">
          <h3 className="mb-4">Team Members ({members.length})</h3>
          <div className="flex flex-col gap-3">
            {members.map((m) => (
              <div key={m._id} className="flex items-center justify-between gap-2">
                <Link to={`/members/${m.user?._id}`} className="flex items-center gap-2" style={{ color: 'var(--color-text)' }}>
                  <Avatar name={m.user?.name} src={m.user?.avatarUrl} size={34} />
                  <div>
                    <div className="font-semibold text-sm">{m.user?.name}</div>
                    <div className="text-xs text-muted" style={{ textTransform: 'capitalize' }}>{m.role}</div>
                  </div>
                </Link>
                <span className={`badge ${m.invitationStatus === 'accepted' ? 'badge-teal' : m.invitationStatus === 'pending' ? 'badge-amber' : 'badge-slate'}`}>
                  {m.invitationStatus}
                </span>
              </div>
            ))}
          </div>
        </aside>
      </div>

      <Modal
        isOpen={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Collaborator"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setInviteOpen(false)}>Cancel</button>
            <button type="submit" form="invite-form" className="btn btn-primary" disabled={!selectedUserId}>
              Send Invitation
            </button>
          </>
        }
      >
        <form id="invite-form" onSubmit={handleInviteSubmit}>
          {directory.length === 0 ? (
            <p className="text-sm text-muted">All active community members have already been invited.</p>
          ) : (
            <div className="form-group">
              <label htmlFor="invite-member" className="form-label">Select member</label>
              <select
                id="invite-member"
                className="form-select"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
              >
                {directory.map((u) => (
                  <option key={u._id} value={u._id}>{u.name} {u.country ? `(${u.country})` : ''}</option>
                ))}
              </select>
            </div>
          )}
        </form>
      </Modal>

      <ConfirmModal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete project?"
        message="This will permanently delete the project and all member records. This action cannot be undone."
        confirmLabel="Delete Project"
        danger
      />

      <ReportModal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="project"
        targetId={project._id}
        targetLabel={project.title}
      />
    </div>
  );
}
