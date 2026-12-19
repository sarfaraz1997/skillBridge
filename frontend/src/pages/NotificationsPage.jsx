import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EmptyState, Spinner } from '../components/ui';

function getLinkForNotification(n) {
  if (n.referenceType === 'exchange') return '/requests';
  if (n.referenceType === 'conversation') return n.referenceId ? `/messages?c=${n.referenceId}` : '/messages';
  if (n.referenceType === 'project') return n.referenceId ? `/projects/${n.referenceId}` : '/projects';
  return null;
}

export function NotificationsPage() {
  const { setUnreadNotifications } = useAuth();
  const { showToast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data?.notifications || []);
      setUnreadNotifications(res.data?.unreadCount || 0);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [setUnreadNotifications, showToast]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, readAt: new Date().toISOString() } : n))
      );
      setUnreadNotifications((c) => Math.max(0, c - 1));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })));
      setUnreadNotifications(0);
      showToast('All notifications marked as read.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const hasUnread = notifications.some((n) => !n.readAt);

  return (
    <div className="container page-section" style={{ maxWidth: 820 }}>
      <div className="page-header">
        <div>
          <h1>Notifications</h1>
          <p className="page-header-subtitle">
            Updates about exchange requests, messages, project invitations, and account status.
          </p>
        </div>
        {hasUnread && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleMarkAllRead}>
            <CheckCheck size={15} aria-hidden="true" /> Mark all as read
          </button>
        )}
      </div>

      {loading ? (
        <Spinner label="Loading notifications..." />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={<Bell size={24} />}
          title="You're all caught up"
          description="Important updates about your exchanges and projects will appear here."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {notifications.map((n) => {
            const href = getLinkForNotification(n);
            return (
              <div
                key={n._id}
                className="card card-compact flex items-start justify-between gap-3 flex-wrap"
                style={{
                  borderLeft: n.readAt ? undefined : '4px solid var(--color-primary)',
                  background: n.readAt ? 'var(--color-surface)' : '#f8f8ff',
                }}
              >
                <div style={{ flex: 1 }}>
                  <div className="flex items-center gap-2">
                    <strong className="text-sm">{n.title}</strong>
                    {!n.readAt && <span className="badge badge-primary">Unread</span>}
                  </div>
                  <p className="text-sm text-secondary mt-1">{n.body}</p>
                  <div className="flex items-center gap-3 mt-2 text-xs text-muted">
                    <span>{new Date(n.createdAt).toLocaleString()}</span>
                    {href && <Link to={href} className="font-semibold">Open →</Link>}
                  </div>
                </div>
                {!n.readAt && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleMarkRead(n._id)}>
                    Mark read
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
