import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeftRight,
  Award,
  Check,
  MessageSquare,
  Star,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar, EmptyState, Modal, Spinner, StatusBadge } from '../components/ui';

export function RequestsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [roleFilter, setRoleFilter] = useState('all');
  const [exchanges, setExchanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const [reviewExchange, setReviewExchange] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const [historyExchange, setHistoryExchange] = useState(null);

  const loadExchanges = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/exchanges?role=${roleFilter}`);
      setExchanges(res.data?.exchanges || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [roleFilter, showToast]);

  useEffect(() => {
    loadExchanges();
  }, [loadExchanges]);

  const handleAction = async (id, action, successMsg) => {
    setBusyId(id);
    try {
      await api.patch(`/exchanges/${id}/${action}`, {});
      showToast(successMsg, 'success');
      loadExchanges();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenHistory = async (id) => {
    try {
      const res = await api.get(`/exchanges/${id}`);
      setHistoryExchange(res.data.exchange);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewExchange) return;
    setSubmittingReview(true);
    try {
      await api.post('/reviews', {
        exchangeId: reviewExchange._id,
        rating: Number(rating),
        comment,
      });
      showToast('Thank you! Your review has been published.', 'success');
      setReviewExchange(null);
      setRating(5);
      setComment('');
      loadExchanges();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1>Exchange Requests</h1>
          <p className="page-header-subtitle">
            Manage incoming and outgoing requests, track status history, open accepted conversations, and review completed exchanges.
          </p>
        </div>
        <Link to="/discover" className="btn btn-primary">
          Find New Partners
        </Link>
      </div>

      <div className="tabs" role="tablist">
        {[
          { key: 'all', label: 'All Exchanges' },
          { key: 'received', label: 'Incoming Requests' },
          { key: 'sent', label: 'Sent Requests' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={roleFilter === t.key}
            className={`tab-btn ${roleFilter === t.key ? 'active' : ''}`}
            onClick={() => setRoleFilter(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner label="Loading exchange requests..." />
      ) : exchanges.length === 0 ? (
        <EmptyState
          icon={<ArrowLeftRight size={24} />}
          title="No exchange requests here"
          description="Browse active skill offers in Discover to propose a learning exchange."
          action={<Link to="/discover" className="btn btn-primary btn-sm">Browse Discover</Link>}
        />
      ) : (
        <div className="flex flex-col gap-4">
          {exchanges.map((ex) => {
            const isSent = String(ex.requesterId?._id) === String(user?._id);
            const partner = isSent ? ex.recipientId : ex.requesterId;
            const busy = busyId === ex._id;

            return (
              <div key={ex._id} className="card">
                <div className="flex items-start justify-between flex-wrap gap-4">
                  <div className="flex items-start gap-3" style={{ flex: 1, minWidth: 260 }}>
                    <Avatar name={partner?.name} src={partner?.avatarUrl} size={44} />
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <StatusBadge status={ex.status} />
                        <span className="text-xs text-muted">
                          {isSent ? 'Outgoing' : 'Incoming'} • {new Date(ex.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="mt-2">{ex.skillId?.title || 'Skill Exchange'}</h3>
                      <p className="text-sm text-muted mt-1">
                        Partner:{' '}
                        <Link to={`/members/${partner?._id}`} className="font-semibold">
                          {partner?.name}
                        </Link>
                        {ex.offeredSkillId && (
                          <> • In exchange for: <strong>{ex.offeredSkillId.title}</strong></>
                        )}
                      </p>
                      {ex.message && (
                        <p className="text-sm mt-2 card-subtle" style={{ padding: '10px 12px' }}>
                          "{ex.message}"
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 items-center">
                    {ex.status === 'pending' && !isSent && (
                      <>
                        <button
                          type="button"
                          className="btn btn-teal btn-sm"
                          disabled={busy}
                          onClick={() => handleAction(ex._id, 'accept', 'Exchange accepted! Messaging is now open.')}
                        >
                          <Check size={14} aria-hidden="true" /> Accept
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={busy}
                          onClick={() => handleAction(ex._id, 'decline', 'Exchange request declined.')}
                        >
                          <X size={14} aria-hidden="true" /> Decline
                        </button>
                      </>
                    )}

                    {ex.status === 'pending' && isSent && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={busy}
                        onClick={() => handleAction(ex._id, 'cancel', 'Exchange request cancelled.')}
                      >
                        Cancel Request
                      </button>
                    )}

                    {ex.status === 'accepted' && (
                      <>
                        <Link to={ex.conversationId ? `/messages?c=${ex.conversationId}` : '/messages'} className="btn btn-primary btn-sm">
                          <MessageSquare size={14} aria-hidden="true" /> Message
                        </Link>
                        <button
                          type="button"
                          className="btn btn-teal btn-sm"
                          disabled={busy}
                          onClick={() => handleAction(ex._id, 'complete', 'Exchange marked completed! You can now leave feedback.')}
                        >
                          <Award size={14} aria-hidden="true" /> Mark Complete
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          disabled={busy}
                          title="Flag disagreement for review"
                          onClick={() => handleAction(ex._id, 'dispute', 'Exchange flagged for review.')}
                        >
                          <AlertTriangle size={14} aria-hidden="true" /> Flag
                        </button>
                      </>
                    )}

                    {ex.status === 'completed' && !ex.hasMyReview && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => { setReviewExchange(ex); setRating(5); setComment(''); }}
                      >
                        <Star size={14} aria-hidden="true" /> Leave Review
                      </button>
                    )}

                    {ex.status === 'completed' && ex.hasMyReview && (
                      <span className="badge badge-teal">
                        <Star size={12} aria-hidden="true" /> Reviewed ({ex.myReview?.rating}★)
                      </span>
                    )}

                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleOpenHistory(ex._id)}
                    >
                      History
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Review Modal */}
      <Modal
        isOpen={Boolean(reviewExchange)}
        onClose={() => setReviewExchange(null)}
        title="Leave Exchange Feedback"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setReviewExchange(null)}>
              Cancel
            </button>
            <button type="submit" form="review-form" className="btn btn-primary" disabled={submittingReview}>
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </>
        }
      >
        <form id="review-form" onSubmit={handleSubmitReview}>
          <p className="text-sm text-muted mb-4">
            Rate your experience completing <strong>{reviewExchange?.skillId?.title}</strong>. You may submit one review per completed exchange.
          </p>
          <div className="form-group">
            <label htmlFor="review-rating" className="form-label">Rating (1 to 5 stars)</label>
            <select
              id="review-rating"
              className="form-select"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
            >
              <option value={5}>5 Stars — Outstanding learning partner</option>
              <option value={4}>4 Stars — Great exchange</option>
              <option value={3}>3 Stars — Good, met expectations</option>
              <option value={2}>2 Stars — Below expectations</option>
              <option value={1}>1 Star — Poor experience</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="review-comment" className="form-label">Written feedback (optional)</label>
            <textarea
              id="review-comment"
              className="form-textarea"
              maxLength={1000}
              placeholder="Share what you learned or how helpful the session was."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      {/* Audit Status History Modal (FR-08.7) */}
      <Modal
        isOpen={Boolean(historyExchange)}
        onClose={() => setHistoryExchange(null)}
        title="Exchange Status History"
      >
        {historyExchange && (
          <div className="flex flex-col gap-3">
            {(historyExchange.statusHistory || []).map((h, i) => (
              <div key={i} className="card-subtle flex items-start justify-between gap-2">
                <div>
                  <StatusBadge status={h.status} />
                  <p className="text-sm mt-1">{h.note || 'Status updated'}</p>
                  <span className="text-xs text-muted">
                    By {h.changedBy?.name || 'Member'}
                  </span>
                </div>
                <span className="text-xs text-muted" style={{ whiteSpace: 'nowrap' }}>
                  {new Date(h.changedAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
