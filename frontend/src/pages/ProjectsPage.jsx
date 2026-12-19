import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, Plus, Users } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { EmptyState, Modal, Spinner, StatusBadge } from '../components/ui';

export function ProjectsPage() {
  const { showToast } = useToast();
  const [scope, setScope] = useState('all');
  const [projects, setProjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    categoryId: '',
    milestonesText: 'Define goals and scope\nBuild first milestone\nReview and share outcome',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([
        api.get(`/projects?scope=${scope}`),
        api.get('/categories'),
      ]);
      setProjects(pRes.data?.projects || []);
      setCategories(cRes.data?.categories || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [scope, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const milestones = form.milestonesText
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length >= 2)
        .slice(0, 12)
        .map((title) => ({ title }));

      await api.post('/projects', {
        title: form.title.trim(),
        description: form.description.trim(),
        categoryId: form.categoryId || null,
        milestones,
      });
      showToast('Project created successfully!', 'success');
      setCreateOpen(false);
      setForm({ title: '', description: '', categoryId: '', milestonesText: '' });
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1>Collaborative Projects</h1>
          <p className="page-header-subtitle">
            Turn your learning exchanges into shared practical projects with milestones, invitations, and activity logs.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
          <Plus size={16} aria-hidden="true" /> New Project
        </button>
      </div>

      <div className="tabs" role="tablist">
        {[
          { key: 'all', label: 'All Community Projects' },
          { key: 'mine', label: 'My Projects' },
          { key: 'invitations', label: 'Pending Invitations' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={scope === t.key}
            className={`tab-btn ${scope === t.key ? 'active' : ''}`}
            onClick={() => setScope(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner label="Loading projects..." />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban size={24} />}
          title="No projects found in this view"
          description={
            scope === 'invitations'
              ? 'You have no pending project invitations right now.'
              : 'Create a collaborative project to apply your newly exchanged skills.'
          }
          action={
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setCreateOpen(true)}>
              Create Project
            </button>
          }
        />
      ) : (
        <div className="grid grid-2">
          {projects.map((proj) => (
            <article key={proj._id} className="card card-hover flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
                  <StatusBadge status={proj.status} />
                  {proj.myInvitationStatus === 'pending' && (
                    <span className="badge badge-amber">Invitation Pending</span>
                  )}
                  {proj.categoryId && <span className="badge badge-slate">{proj.categoryId.name}</span>}
                </div>
                <h3>{proj.title}</h3>
                <p className="text-sm mt-2">{proj.description}</p>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-muted mb-1">
                  <span>Progress</span>
                  <span className="font-semibold">{proj.progress}%</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${proj.progress}%` }} />
                </div>

                <div className="flex items-center justify-between mt-4" style={{ paddingTop: 12, borderTop: '1px solid var(--color-border)' }}>
                  <span className="text-xs text-muted flex items-center gap-1">
                    <Users size={13} aria-hidden="true" />
                    {proj.memberCount} member{proj.memberCount === 1 ? '' : 's'} • Owner: {proj.ownerId?.name}
                  </span>
                  <Link to={`/projects/${proj._id}`} className="btn btn-secondary btn-sm">
                    Open →
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Collaborative Project"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="create-project-form" className="btn btn-primary" disabled={creating}>
              {creating ? 'Creating...' : 'Create Project'}
            </button>
          </>
        }
      >
        <form id="create-project-form" onSubmit={handleCreate}>
          <div className="form-group">
            <label htmlFor="proj-title" className="form-label">Project title <span className="form-required">*</span></label>
            <input
              id="proj-title"
              className="form-input"
              maxLength={100}
              placeholder="e.g., Open Design System Kit"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="proj-category" className="form-label">Category</label>
            <select
              id="proj-category"
              className="form-select"
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            >
              <option value="">General</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="proj-desc" className="form-label">Description <span className="form-required">*</span></label>
            <textarea
              id="proj-desc"
              className="form-textarea"
              maxLength={1500}
              placeholder="Explain what collaborators will build and learn together."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="proj-milestones" className="form-label">Initial milestones (one per line)</label>
            <textarea
              id="proj-milestones"
              className="form-textarea"
              value={form.milestonesText}
              onChange={(e) => setForm({ ...form, milestonesText: e.target.value })}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
