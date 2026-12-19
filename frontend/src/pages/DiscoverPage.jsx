import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeftRight, Compass, Flag, Globe2, Search, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar, EmptyState, Modal, Spinner, StatusBadge } from '../components/ui';
import { ReportModal } from '../components/ReportModal';

export function DiscoverPage() {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tab, setTab] = useState('marketplace');
  const [categories, setCategories] = useState([]);
  const [facets, setFacets] = useState({ countries: [], timeZones: [] });
  const [skills, setSkills] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 0, total: 0 });
  const [matches, setMatches] = useState([]);
  const [matchDisclaimer, setMatchDisclaimer] = useState('');
  const [myTeachSkills, setMyTeachSkills] = useState([]);

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [level, setLevel] = useState('');
  const [country, setCountry] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [requestSkill, setRequestSkill] = useState(null);
  const [offeredSkillId, setOfferedSkillId] = useState('');
  const [requestMsg, setRequestMsg] = useState('');
  const [sending, setSending] = useState(false);

  const [reportTarget, setReportTarget] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get('/categories').catch(() => ({ data: { categories: [] } })),
      api.get('/skills/facets').catch(() => ({ data: { countries: [], timeZones: [] } })),
    ]).then(([catRes, facetRes]) => {
      setCategories(catRes.data?.categories || []);
      setFacets(facetRes.data || { countries: [], timeZones: [] });
    });
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      api.get('/skills/mine')
        .then((res) => setMyTeachSkills((res.data?.skills || []).filter((s) => s.kind === 'teach' && s.isActive)))
        .catch(() => {});
    }
  }, [isAuthenticated]);

  const loadMarketplace = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('kind', 'teach');
      params.set('page', String(page));
      params.set('limit', '9');
      params.set('sort', sort);
      if (q.trim()) params.set('q', q.trim());
      if (category) params.set('category', category);
      if (level) params.set('level', level);
      if (country) params.set('country', country);

      const res = await api.get(`/skills?${params.toString()}`);
      setSkills(res.data?.skills || []);
      setMeta(res.meta || { page: 1, totalPages: 0, total: 0 });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [q, category, level, country, sort, page, showToast]);

  const loadMatches = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const res = await api.get('/matches?limit=12');
      setMatches(res.data?.matches || []);
      setMatchDisclaimer(res.data?.disclaimer || '');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, showToast]);

  useEffect(() => {
    if (tab === 'marketplace') {
      loadMarketplace();
    } else {
      loadMatches();
    }
  }, [tab, loadMarketplace, loadMatches]);

  const openRequestModal = (skill) => {
    if (!isAuthenticated) {
      showToast('Please sign in to send an exchange request.', 'info');
      navigate('/login', { state: { from: '/discover' } });
      return;
    }
    setRequestSkill(skill);
    setOfferedSkillId(myTeachSkills[0]?._id || '');
    setRequestMsg('');
  };

  const handleSendRequest = async (e) => {
    e.preventDefault();
    if (!requestSkill) return;
    setSending(true);
    try {
      await api.post('/exchanges', {
        skillId: requestSkill._id,
        offeredSkillId: offeredSkillId || null,
        message: requestMsg,
      });
      showToast('Exchange request sent! You can track it in Requests.', 'success');
      setRequestSkill(null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  const handleClearFilters = () => {
    setQ('');
    setCategory('');
    setLevel('');
    setCountry('');
    setSort('newest');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1>Discover Skills & Partners</h1>
          <p className="page-header-subtitle">
            Search active skill offers across categories and locations, or explore reciprocal matches tailored to your goals.
          </p>
        </div>
        {isAuthenticated && (
          <Link to="/my-skills" className="btn btn-primary">
            + Offer a Skill
          </Link>
        )}
      </div>

      <div className="tabs" role="tablist" aria-label="Discovery view">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'marketplace'}
          className={`tab-btn ${tab === 'marketplace' ? 'active' : ''}`}
          onClick={() => setTab('marketplace')}
        >
          <Compass size={16} aria-hidden="true" />
          Skill Marketplace
        </button>
        {isAuthenticated && (
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'matches'}
            className={`tab-btn ${tab === 'matches' ? 'active' : ''}`}
            onClick={() => setTab('matches')}
          >
            <Sparkles size={16} aria-hidden="true" />
            Suggested Matches
          </button>
        )}
      </div>

      {tab === 'marketplace' ? (
        <>
          {/* Filter Bar */}
          <div className="filter-bar">
            <div>
              <label htmlFor="discover-search" className="form-label text-xs">Search keyword</label>
              <div style={{ position: 'relative' }}>
                <Search
                  size={15}
                  style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }}
                  aria-hidden="true"
                />
                <input
                  id="discover-search"
                  type="search"
                  className="form-input"
                  style={{ paddingLeft: 34 }}
                  placeholder="e.g., React, Spanish, Guitar..."
                  value={q}
                  onChange={(e) => { setQ(e.target.value); setPage(1); }}
                />
              </div>
            </div>

            <div>
              <label htmlFor="discover-category" className="form-label text-xs">Category</label>
              <select
                id="discover-category"
                className="form-select"
                value={category}
                onChange={(e) => { setCategory(e.target.value); setPage(1); }}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="discover-level" className="form-label text-xs">Proficiency</label>
              <select
                id="discover-level"
                className="form-select"
                value={level}
                onChange={(e) => { setLevel(e.target.value); setPage(1); }}
              >
                <option value="">Any level</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label htmlFor="discover-country" className="form-label text-xs">Country</label>
              <select
                id="discover-country"
                className="form-select"
                value={country}
                onChange={(e) => { setCountry(e.target.value); setPage(1); }}
              >
                <option value="">Anywhere</option>
                {facets.countries.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="discover-sort" className="form-label text-xs">Sort by</label>
              <select
                id="discover-sort"
                className="form-select"
                value={sort}
                onChange={(e) => { setSort(e.target.value); setPage(1); }}
              >
                <option value="newest">Newest first</option>
                <option value="title">Title (A–Z)</option>
                <option value="oldest">Oldest first</option>
              </select>
            </div>
          </div>

          {!loading && (
            <div className="flex items-center justify-between flex-wrap gap-2 mb-4 text-sm text-muted">
              <span>Showing {skills.length} of {meta.total} active skill offer{meta.total === 1 ? '' : 's'}</span>
              {(q || category || level || country) && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleClearFilters}>
                  Clear filters
                </button>
              )}
            </div>
          )}

          {loading ? (
            <Spinner label="Searching skill marketplace..." />
          ) : skills.length === 0 ? (
            <EmptyState
              icon={<Search size={24} />}
              title="No matching skill listings found"
              description="Try broadening your search keyword or clearing active filters to see more offers."
              action={
                <button type="button" className="btn btn-secondary" onClick={handleClearFilters}>
                  Reset filters
                </button>
              }
            />
          ) : (
            <>
              <div className="grid grid-3">
                {skills.map((skill) => {
                  const isOwn = user && String(skill.owner?._id) === String(user._id);
                  return (
                    <article key={skill._id} className="card card-hover flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                          <span className="badge badge-slate">{skill.categoryId?.name || 'Skill'}</span>
                          <StatusBadge status={skill.level} />
                        </div>
                        <h3>{skill.title}</h3>
                        <p className="text-sm mt-2">
                          {skill.description || 'Practical peer learning sessions tailored to your goals.'}
                        </p>
                        {skill.tags?.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-3">
                            {skill.tags.slice(0, 4).map((tag) => (
                              <span key={tag} className="text-xs text-muted" style={{ background: 'var(--color-surface-subtle)', padding: '2px 7px', borderRadius: 6 }}>
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-4" style={{ paddingTop: 14, borderTop: '1px solid var(--color-border)' }}>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <Link
                            to={`/members/${skill.owner?._id}`}
                            className="flex items-center gap-2"
                            style={{ color: 'var(--color-text)' }}
                          >
                            <Avatar name={skill.owner?.name} src={skill.owner?.avatarUrl} size={32} />
                            <div>
                              <div className="text-sm font-semibold">{skill.owner?.name}</div>
                              {(skill.owner?.country || skill.owner?.timeZone) && (
                                <div className="text-xs text-muted flex items-center gap-1">
                                  <Globe2 size={11} aria-hidden="true" />
                                  {[skill.owner?.country, skill.owner?.timeZone].filter(Boolean).join(' • ')}
                                </div>
                              )}
                            </div>
                          </Link>
                          {isAuthenticated && !isOwn && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              title="Report listing"
                              aria-label={`Report ${skill.title}`}
                              onClick={() => setReportTarget({ type: 'skill', id: skill._id, label: skill.title })}
                            >
                              <Flag size={14} />
                            </button>
                          )}
                        </div>

                        {isOwn ? (
                          <Link to="/my-skills" className="btn btn-secondary btn-sm btn-block">
                            Manage your listing
                          </Link>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm btn-block"
                            onClick={() => openRequestModal(skill)}
                          >
                            <ArrowLeftRight size={14} aria-hidden="true" />
                            Request Exchange
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              {meta.totalPages > 1 && (
                <div className="pagination" role="navigation" aria-label="Pagination">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </button>
                  <span className="text-sm text-muted">
                    Page {meta.page} of {meta.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page >= meta.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </>
      ) : (
        /* Suggested Matches Tab */
        <div>
          {matchDisclaimer && (
            <div className="alert alert-info mb-6">
              <Sparkles size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <span>{matchDisclaimer}</span>
            </div>
          )}

          {loading ? (
            <Spinner label="Computing reciprocal matches..." />
          ) : matches.length === 0 ? (
            <EmptyState
              icon={<Sparkles size={24} />}
              title="No match suggestions yet"
              description="Add at least one active Teach Offer and one Learning Goal in My Skills so SkillBridge can suggest reciprocal partners."
              action={<Link to="/my-skills" className="btn btn-primary">Go to My Skills</Link>}
            />
          ) : (
            <div className="grid grid-2">
              {matches.map((match) => (
                <div key={match.partner._id} className="card card-hover flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <Link
                        to={`/members/${match.partner._id}`}
                        className="flex items-center gap-3"
                        style={{ color: 'var(--color-text)' }}
                      >
                        <Avatar name={match.partner.name} src={match.partner.avatarUrl} size={46} />
                        <div>
                          <div className="font-bold">{match.partner.name}</div>
                          <div className="text-xs text-muted">
                            {[match.partner.country, match.partner.timeZone].filter(Boolean).join(' • ') || 'SkillBridge member'}
                          </div>
                        </div>
                      </Link>
                      <span className={`badge ${match.isReciprocal ? 'badge-teal' : 'badge-primary'}`}>
                        {match.isReciprocal ? 'Reciprocal' : 'Suggested'} • {match.score} pts
                      </span>
                    </div>

                    <div className="card-subtle mb-3">
                      <div className="text-xs font-bold text-muted mb-1" style={{ textTransform: 'uppercase' }}>
                        Why this match?
                      </div>
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
                        {match.reasons.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>

                    {match.theyCanTeachMe.length > 0 && (
                      <div className="mb-2">
                        <div className="text-xs font-semibold text-muted mb-1">They can teach you:</div>
                        <div className="flex flex-wrap gap-2">
                          {match.theyCanTeachMe.map((s) => (
                            <button
                              key={s._id}
                              type="button"
                              className="badge badge-teal"
                              style={{ cursor: 'pointer' }}
                              onClick={() => openRequestModal({ _id: s._id, title: s.title, owner: match.partner })}
                            >
                              {s.title} ({s.level})
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 mt-4">
                    <Link to={`/members/${match.partner._id}`} className="btn btn-secondary btn-sm btn-block">
                      View Profile
                    </Link>
                    {match.theyCanTeachMe[0] && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm btn-block"
                        onClick={() => openRequestModal({ _id: match.theyCanTeachMe[0]._id, title: match.theyCanTeachMe[0].title, owner: match.partner })}
                      >
                        Request Exchange
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Exchange Request Modal */}
      <Modal
        isOpen={Boolean(requestSkill)}
        onClose={() => setRequestSkill(null)}
        title="Send Exchange Request"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setRequestSkill(null)} disabled={sending}>
              Cancel
            </button>
            <button type="submit" form="exchange-req-form" className="btn btn-primary" disabled={sending}>
              {sending ? 'Sending...' : 'Send Request'}
            </button>
          </>
        }
      >
        {requestSkill && (
          <form id="exchange-req-form" onSubmit={handleSendRequest}>
            <div className="card-subtle mb-4">
              <div className="text-xs text-muted">Requesting to learn:</div>
              <div className="font-bold mt-1">{requestSkill.title}</div>
              <div className="text-xs text-muted mt-1">From {requestSkill.owner?.name}</div>
            </div>

            <div className="form-group">
              <label htmlFor="req-offered" className="form-label">Offer one of your skills in return (optional)</label>
              <select
                id="req-offered"
                className="form-select"
                value={offeredSkillId}
                onChange={(e) => setOfferedSkillId(e.target.value)}
              >
                <option value="">Decide together later</option>
                {myTeachSkills.map((s) => (
                  <option key={s._id} value={s._id}>{s.title} ({s.level})</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="req-message" className="form-label">Introduction message</label>
              <textarea
                id="req-message"
                className="form-textarea"
                maxLength={800}
                placeholder="Introduce yourself, share your learning goal, and suggest a convenient time window."
                value={requestMsg}
                onChange={(e) => setRequestMsg(e.target.value)}
              />
              <span className="form-hint">{requestMsg.length}/800 characters</span>
            </div>
          </form>
        )}
      </Modal>

      <ReportModal
        isOpen={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetType={reportTarget?.type}
        targetId={reportTarget?.id}
        targetLabel={reportTarget?.label}
      />
    </div>
  );
}
