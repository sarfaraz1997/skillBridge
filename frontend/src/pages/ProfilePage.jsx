import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Award, Camera, Flag, Globe2, Lock, ShieldAlert, Star } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar, ConfirmModal, Spinner, StatusBadge } from '../components/ui';
import { ReportModal } from '../components/ReportModal';

export function ProfileSettingsPage() {
  const { user, updateUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    bio: '',
    country: '',
    city: '',
    timeZone: 'UTC',
    privacySettings: {
      showBio: true,
      showCountry: true,
      showCity: false,
      showTimeZone: true,
      showEmail: false,
    },
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deactivateMode, setDeactivateMode] = useState(null);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        bio: user.bio || '',
        country: user.country || '',
        city: user.city || '',
        timeZone: user.timeZone || 'UTC',
        privacySettings: {
          showBio: user.privacySettings?.showBio !== false,
          showCountry: user.privacySettings?.showCountry !== false,
          showCity: user.privacySettings?.showCity === true,
          showTimeZone: user.privacySettings?.showTimeZone !== false,
          showEmail: user.privacySettings?.showEmail === true,
        },
      });
    }
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.patch('/users/me', form);
      updateUser(res.data.user);
      showToast('Profile and privacy settings saved.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Please select a JPEG, PNG, or WebP image.', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast('Image must be 2 MB or smaller.', 'error');
      return;
    }
    const fd = new FormData();
    fd.append('avatar', file);
    setUploading(true);
    try {
      const res = await api.upload('/users/me/avatar', fd);
      updateUser(res.data.user);
      showToast('Profile image updated.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDeactivate = async () => {
    try {
      await api.post('/users/me/deactivate', { mode: deactivateMode });
      showToast(
        deactivateMode === 'delete'
          ? 'Your personal data has been removed and your account closed.'
          : 'Your account has been deactivated.',
        'info'
      );
      await logout();
      navigate('/', { replace: true });
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="container page-section" style={{ maxWidth: 840 }}>
      <div className="page-header">
        <div>
          <h1>Profile & Privacy</h1>
          <p className="page-header-subtitle">
            Control your public display information and decide exactly what other SkillBridge members can see.
          </p>
        </div>
      </div>

      {/* Avatar Upload */}
      <div className="card mb-6 flex items-center gap-4 flex-wrap">
        <Avatar name={user?.name} src={user?.avatarUrl} size={74} />
        <div style={{ flex: 1 }}>
          <h3>{user?.name}</h3>
          <p className="text-sm text-muted">{user?.email}</p>
          <p className="text-xs text-muted mt-1">Allowed formats: JPEG, PNG, WebP • Max 2 MB</p>
        </div>
        <label className="btn btn-secondary btn-sm" style={{ cursor: uploading ? 'wait' : 'pointer' }}>
          <Camera size={15} aria-hidden="true" />
          {uploading ? 'Uploading...' : 'Change Photo'}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handleAvatarChange} disabled={uploading} />
        </label>
      </div>

      <form onSubmit={handleSave} className="card mb-6">
        <h2 className="mb-4">Personal Details</h2>
        <div className="form-group">
          <label htmlFor="prof-name" className="form-label">Display name</label>
          <input
            id="prof-name"
            className="form-input"
            maxLength={80}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="prof-bio" className="form-label">Biography</label>
          <textarea
            id="prof-bio"
            className="form-textarea"
            maxLength={600}
            placeholder="Share your background, interests, and teaching style."
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />
          <span className="form-hint">{form.bio.length}/600 characters</span>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="prof-country" className="form-label">Country</label>
            <input
              id="prof-country"
              className="form-input"
              maxLength={80}
              value={form.country}
              onChange={(e) => setForm({ ...form, country: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label htmlFor="prof-city" className="form-label">City</label>
            <input
              id="prof-city"
              className="form-input"
              maxLength={80}
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="prof-tz" className="form-label">Time zone</label>
          <input
            id="prof-tz"
            className="form-input"
            placeholder="e.g., Europe/London, Asia/Karachi, America/Toronto"
            value={form.timeZone}
            onChange={(e) => setForm({ ...form, timeZone: e.target.value })}
          />
        </div>

        <hr className="divider" />

        <h2 className="flex items-center gap-2 mb-2">
          <Lock size={18} color="var(--color-primary)" aria-hidden="true" />
          Public Visibility Controls
        </h2>
        <p className="text-sm text-muted mb-4">
          Your email address is hidden by default for privacy. Choose which optional fields are visible on your public profile.
        </p>

        <div className="flex flex-col gap-3 mb-6">
          {[
            { key: 'showBio', label: 'Show biography on public profile' },
            { key: 'showCountry', label: 'Show country (allows filtering by country in Discover)' },
            { key: 'showCity', label: 'Show city on public profile' },
            { key: 'showTimeZone', label: 'Show time zone to help coordinate sessions' },
            { key: 'showEmail', label: 'Show email address publicly (not recommended)' },
          ].map((item) => (
            <label key={item.key} className="checkbox-label">
              <input
                type="checkbox"
                checked={form.privacySettings[item.key]}
                onChange={(e) =>
                  setForm({
                    ...form,
                    privacySettings: { ...form.privacySettings, [item.key]: e.target.checked },
                  })
                }
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving changes...' : 'Save Profile & Privacy'}
        </button>
      </form>

      {/* Account Controls (FR-14.3, FR-14.4) */}
      <div className="card" style={{ borderColor: 'var(--color-rose-border)' }}>
        <h3 className="flex items-center gap-2" style={{ color: 'var(--color-rose)' }}>
          <ShieldAlert size={18} aria-hidden="true" />
          Account Controls
        </h3>
        <p className="text-sm text-muted mt-2 mb-4">
          Deactivating hides your profile and skill listings. Deleting anonymizes your personal details while retaining audit integrity.
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDeactivateMode('deactivate')}>
            Deactivate Account
          </button>
          <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeactivateMode('delete')}>
            Delete & Anonymize Data
          </button>
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(deactivateMode)}
        onClose={() => setDeactivateMode(null)}
        onConfirm={handleDeactivate}
        title={deactivateMode === 'delete' ? 'Delete and anonymize account?' : 'Deactivate your account?'}
        message={
          deactivateMode === 'delete'
            ? 'This permanently removes your name, email, bio, and profile image and closes your account. You will be signed out immediately.'
            : 'Your profile and active skill listings will be hidden from the marketplace and you will be signed out.'
        }
        confirmLabel={deactivateMode === 'delete' ? 'Confirm Permanent Deletion' : 'Confirm Deactivation'}
        danger
      />
    </div>
  );
}

export function MemberPublicProfilePage() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.get(`/users/${id}`)
      .then((res) => setProfileData(res.data))
      .catch(() => setProfileData(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Spinner label="Loading member profile..." />;
  if (!profileData) {
    return (
      <div className="container page-section">
        <div className="alert alert-error">Member profile not found or unavailable.</div>
      </div>
    );
  }

  const { user: member, skills, reviews, stats } = profileData;
  const isOwn = user && String(user._id) === String(member._id);

  return (
    <div className="container page-section" style={{ maxWidth: 960 }}>
      <div className="card mb-6 flex items-start justify-between flex-wrap gap-4">
        <div className="flex items-start gap-4 flex-wrap">
          <Avatar name={member.name} src={member.avatarUrl} size={76} />
          <div>
            <h1>{member.name}</h1>
            <div className="flex flex-wrap gap-3 mt-2 text-sm text-muted">
              {(member.city || member.country || member.timeZone) && (
                <span className="flex items-center gap-1">
                  <Globe2 size={14} aria-hidden="true" />
                  {[member.city, member.country, member.timeZone].filter(Boolean).join(' • ')}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Award size={14} aria-hidden="true" />
                {stats.completedExchanges} completed exchange{stats.completedExchanges === 1 ? '' : 's'}
              </span>
              {stats.averageRating !== null && (
                <span className="flex items-center gap-1 font-semibold" style={{ color: 'var(--color-amber)' }}>
                  <Star size={14} aria-hidden="true" />
                  {stats.averageRating} ({stats.ratingCount} review{stats.ratingCount === 1 ? '' : 's'})
                </span>
              )}
            </div>
            {member.bio && <p className="mt-3" style={{ maxWidth: 580 }}>{member.bio}</p>}
          </div>
        </div>

        {isAuthenticated && !isOwn && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReportOpen(true)}>
            <Flag size={14} aria-hidden="true" /> Report Profile
          </button>
        )}
      </div>

      <div className="grid grid-2 mb-6">
        <div className="card">
          <h2 className="mb-3">Teaches</h2>
          {skills.filter((s) => s.kind === 'teach').length === 0 ? (
            <p className="text-sm text-muted">No active teach offers.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {skills.filter((s) => s.kind === 'teach').map((s) => (
                <div key={s._id} className="card-subtle">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{s.title}</span>
                    <StatusBadge status={s.level} />
                  </div>
                  {s.description && <p className="text-xs text-muted mt-1">{s.description}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="mb-3">Wants to Learn</h2>
          {skills.filter((s) => s.kind === 'learn').length === 0 ? (
            <p className="text-sm text-muted">No learning goals listed.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {skills.filter((s) => s.kind === 'learn').map((s) => (
                <div key={s._id} className="card-subtle">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{s.title}</span>
                    <StatusBadge status={s.level} />
                  </div>
                  {s.description && <p className="text-xs text-muted mt-1">{s.description}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h2 className="mb-4">Reviews ({reviews.length})</h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-muted">No reviews yet.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {reviews.map((r) => (
              <div key={r._id} className="card-subtle">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <Avatar name={r.reviewerId?.name} src={r.reviewerId?.avatarUrl} size={28} />
                    <span className="font-semibold text-sm">{r.reviewerId?.name}</span>
                  </div>
                  <span className="badge badge-amber">
                    <Star size={12} aria-hidden="true" /> {r.rating} / 5
                  </span>
                </div>
                {r.comment && <p className="text-sm">{r.comment}</p>}
                <div className="text-xs text-muted mt-2">{new Date(r.createdAt).toLocaleDateString()}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ReportModal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="user"
        targetId={member._id}
        targetLabel={member.name}
      />
    </div>
  );
}
