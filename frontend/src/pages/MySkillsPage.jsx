import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, Edit3, Eye, EyeOff, Plus, Sparkles, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { ConfirmModal, EmptyState, Modal, Spinner, StatusBadge } from '../components/ui';

const emptyForm = {
  title: '',
  categoryId: '',
  kind: 'teach',
  level: 'intermediate',
  description: '',
  tags: '',
  isActive: true,
};

export function MySkillsPage() {
  const { showToast } = useToast();
  const [skills, setSkills] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, cRes] = await Promise.all([api.get('/skills/mine'), api.get('/categories')]);
      setSkills(sRes.data?.skills || []);
      setCategories(cRes.data?.categories || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = (kind = 'teach') => {
    setEditingId(null);
    setForm({ ...emptyForm, kind, categoryId: categories[0]?._id || '' });
    setModalOpen(true);
  };

  const openEdit = (skill) => {
    setEditingId(skill._id);
    setForm({
      title: skill.title,
      categoryId: skill.categoryId?._id || skill.categoryId || '',
      kind: skill.kind,
      level: skill.level,
      description: skill.description || '',
      tags: (skill.tags || []).join(', '),
      isActive: skill.isActive,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (form.title.trim().length < 2) {
      showToast('Skill title must be at least 2 characters.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        categoryId: form.categoryId,
        kind: form.kind,
        level: form.level,
        description: form.description.trim(),
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 8),
        isActive: form.isActive,
      };
      if (editingId) {
        await api.patch(`/skills/${editingId}`, payload);
        showToast('Skill updated successfully.', 'success');
      } else {
        await api.post('/skills', payload);
        showToast('Skill added to your profile.', 'success');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (skill) => {
    try {
      await api.patch(`/skills/${skill._id}`, { isActive: !skill.isActive });
      showToast(
        skill.isActive ? 'Listing hidden from marketplace.' : 'Listing is now active in marketplace.',
        'success'
      );
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/skills/${deleteTarget._id}`);
      showToast('Skill removed.', 'success');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const teachSkills = skills.filter((s) => s.kind === 'teach');
  const learnSkills = skills.filter((s) => s.kind === 'learn');

  const renderSection = (title, subtitle, icon, list, kind) => (
    <section className="mb-6">
      <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
        <div>
          <h2 className="flex items-center gap-2">
            {icon}
            {title} ({list.length})
          </h2>
          <p className="text-sm text-muted mt-1">{subtitle}</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => openCreate(kind)}>
          <Plus size={15} aria-hidden="true" />
          Add {kind === 'teach' ? 'Teach Offer' : 'Learning Goal'}
        </button>
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={icon}
          title={kind === 'teach' ? 'No teachable skills listed yet' : 'No learning goals listed yet'}
          description={
            kind === 'teach'
              ? 'Publish a skill you can share with others so learners can send you exchange requests.'
              : 'Tell SkillBridge what you want to learn to unlock reciprocal partner matches.'
          }
          action={
            <button type="button" className="btn btn-primary btn-sm" onClick={() => openCreate(kind)}>
              <Plus size={14} aria-hidden="true" /> Add first {kind === 'teach' ? 'offer' : 'goal'}
            </button>
          }
        />
      ) : (
        <div className="grid grid-2">
          {list.map((skill) => (
            <div
              key={skill._id}
              className="card flex flex-col justify-between"
              style={{ opacity: skill.isActive ? 1 : 0.72 }}
            >
              <div>
                <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="badge badge-slate">{skill.categoryId?.name || 'General'}</span>
                    <StatusBadge status={skill.level} />
                    {!skill.isActive && <span className="badge badge-amber">Inactive</span>}
                  </div>
                </div>
                <h3>{skill.title}</h3>
                {skill.description && <p className="text-sm mt-2">{skill.description}</p>}
                {skill.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3">
                    {skill.tags.map((t) => (
                      <span key={t} className="text-xs text-muted" style={{ background: 'var(--color-surface-subtle)', padding: '2px 7px', borderRadius: 6 }}>
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2 mt-4" style={{ paddingTop: 12, borderTop: '1px solid var(--color-border)' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(skill)}>
                  <Edit3 size={13} aria-hidden="true" /> Edit
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleToggleActive(skill)}>
                  {skill.isActive ? <EyeOff size={13} aria-hidden="true" /> : <Eye size={13} aria-hidden="true" />}
                  {skill.isActive ? 'Deactivate' : 'Activate'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ color: 'var(--color-rose)' }}
                  onClick={() => setDeleteTarget(skill)}
                >
                  <Trash2 size={13} aria-hidden="true" /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1>My Skills & Learning Goals</h1>
          <p className="page-header-subtitle">
            Keep your teachable offers and learning goals up to date to appear in the marketplace and get better matches.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => openCreate('teach')}>
          <Plus size={16} aria-hidden="true" /> Add Skill
        </button>
      </div>

      {loading ? (
        <Spinner label="Loading your skill records..." />
      ) : (
        <>
          {renderSection(
            'Skills I Can Teach',
            'Active offers appear in the public Skill Marketplace and match suggestions.',
            <Sparkles size={20} color="var(--color-teal)" aria-hidden="true" />,
            teachSkills,
            'teach'
          )}
          <hr className="divider" />
          {renderSection(
            'Skills I Want to Learn',
            'Learning goals power our deterministic reciprocal matching engine.',
            <BookOpen size={20} color="var(--color-primary)" aria-hidden="true" />,
            learnSkills,
            'learn'
          )}
        </>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Skill Record' : 'Add Skill Record'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="skill-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Skill'}
            </button>
          </>
        }
      >
        <form id="skill-form" onSubmit={handleSave}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="skill-kind" className="form-label">Type</label>
              <select
                id="skill-kind"
                className="form-select"
                value={form.kind}
                onChange={(e) => setForm({ ...form, kind: e.target.value })}
              >
                <option value="teach">Teach (I can offer)</option>
                <option value="learn">Learn (I want to learn)</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="skill-level" className="form-label">Proficiency Level</label>
              <select
                id="skill-level"
                className="form-select"
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value })}
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="skill-title" className="form-label">
              Skill title <span className="form-required">*</span>
            </label>
            <input
              id="skill-title"
              className="form-input"
              maxLength={80}
              placeholder="e.g., React.js Fundamentals"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="skill-category" className="form-label">
              Category <span className="form-required">*</span>
            </label>
            <select
              id="skill-category"
              className="form-select"
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              required
            >
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="skill-description" className="form-label">Description</label>
            <textarea
              id="skill-description"
              className="form-textarea"
              maxLength={1000}
              placeholder="Share what topics you can cover or what you hope to achieve."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <span className="form-hint">{form.description.length}/1000 characters</span>
          </div>

          <div className="form-group">
            <label htmlFor="skill-tags" className="form-label">Keywords / Tags (comma-separated)</label>
            <input
              id="skill-tags"
              className="form-input"
              placeholder="e.g., react, frontend, hooks"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
            />
          </div>

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            <span>Active and discoverable in marketplace & matching suggestions</span>
          </label>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Remove skill record?"
        message={`Are you sure you want to permanently remove "${deleteTarget?.title}"?`}
        confirmLabel="Remove"
        danger
        loading={deleting}
      />
    </div>
  );
}
