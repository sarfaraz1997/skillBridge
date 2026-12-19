import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Flag, MessageSquare, Send } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar, EmptyState, Spinner } from '../components/ui';
import { ReportModal } from '../components/ReportModal';

export function MessagesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(searchParams.get('c') || '');
  const [messages, setMessages] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [reportTarget, setReportTarget] = useState(null);

  const bottomRef = useRef(null);

  const loadConversations = useCallback(async () => {
    try {
      const res = await api.get('/conversations');
      const list = res.data?.conversations || [];
      setConversations(list);
      if (!activeId && list.length > 0) {
        setActiveId(list[0]._id);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeId, showToast]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const loadMessages = useCallback(async (convId) => {
    if (!convId) return;
    setLoadingMsgs(true);
    try {
      const res = await api.get(`/conversations/${convId}/messages`);
      setActiveConv(res.data.conversation);
      setMessages(res.data.messages || []);
      // Reset unread indicator locally
      setConversations((prev) =>
        prev.map((c) => (c._id === convId ? { ...c, unreadCount: 0 } : c))
      );
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingMsgs(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (activeId) {
      loadMessages(activeId);
    }
  }, [activeId, loadMessages]);

  const handleSelectThread = (id) => {
    setActiveId(id);
    setSearchParams({ c: id });
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || !activeId) return;
    setSending(true);
    try {
      const res = await api.post(`/conversations/${activeId}/messages`, { body: trimmed });
      setMessages((prev) => [...prev, res.data.message]);
      setDraft('');
      setConversations((prev) =>
        prev.map((c) =>
          c._id === activeId
            ? { ...c, lastMessagePreview: trimmed.slice(0, 110), lastMessageAt: res.data.message.createdAt }
            : c
        )
      );
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 40);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  const activeThreadSummary = conversations.find((c) => c._id === activeId);
  const otherPerson = activeThreadSummary?.otherParticipant;

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1>Messages</h1>
          <p className="page-header-subtitle">
            Private conversations unlocked by accepted skill exchanges. Only participants can read or send messages.
          </p>
        </div>
      </div>

      {loading ? (
        <Spinner label="Loading conversations..." />
      ) : conversations.length === 0 ? (
        <EmptyState
          icon={<MessageSquare size={24} />}
          title="No conversations yet"
          description="Accept an incoming exchange request or wait for a partner to accept yours to start messaging."
          action={<Link to="/requests" className="btn btn-primary btn-sm">View Requests</Link>}
        />
      ) : (
        <div className="chat-layout">
          <aside className="chat-sidebar" aria-label="Conversation threads">
            {conversations.map((conv) => (
              <button
                key={conv._id}
                type="button"
                className={`chat-thread-item ${conv._id === activeId ? 'active' : ''}`}
                onClick={() => handleSelectThread(conv._id)}
              >
                <Avatar name={conv.otherParticipant?.name} src={conv.otherParticipant?.avatarUrl} size={40} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {conv.otherParticipant?.name || 'Member'}
                    </span>
                    {conv.unreadCount > 0 && (
                      <span className="nav-badge-count">{conv.unreadCount}</span>
                    )}
                  </div>
                  <div className="text-xs text-muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {conv.exchange?.skillId?.title || 'Skill Exchange'}
                  </div>
                  {conv.lastMessagePreview && (
                    <div className="text-xs text-secondary mt-1" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {conv.lastMessagePreview}
                    </div>
                  )}
                </div>
              </button>
            ))}
          </aside>

          <section className="chat-pane" aria-label="Active conversation">
            <div className="chat-header">
              <div className="flex items-center gap-3">
                <Avatar name={otherPerson?.name} src={otherPerson?.avatarUrl} size={38} />
                <div>
                  <div className="font-bold text-sm">{otherPerson?.name || 'Select a conversation'}</div>
                  <div className="text-xs text-muted">
                    {activeConv?.exchangeId?.skillId?.title || 'Exchange conversation'}
                  </div>
                </div>
              </div>
              {otherPerson && (
                <Link to={`/members/${otherPerson._id}`} className="btn btn-secondary btn-sm">
                  View Profile
                </Link>
              )}
            </div>

            <div className="chat-messages">
              {loadingMsgs ? (
                <Spinner label="Loading messages..." />
              ) : messages.length === 0 ? (
                <div style={{ margin: 'auto', textAlign: 'center' }} className="text-sm text-muted">
                  No messages yet. Say hello and propose a convenient time to learn together!
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = String(msg.senderId?._id || msg.senderId) === String(user?._id);
                  return (
                    <div key={msg._id} className={`chat-bubble ${isMine ? 'sent' : 'received'}`}>
                      <div>{msg.body}</div>
                      <div className="chat-meta">
                        <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        {!isMine && (
                          <button
                            type="button"
                            onClick={() =>
                              setReportTarget({
                                type: 'message',
                                id: msg._id,
                                label: `message from ${msg.senderId?.name || 'member'}`,
                              })
                            }
                            style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, display: 'inline-flex', alignItems: 'center', gap: 3 }}
                            title="Report abusive message"
                            aria-label="Report abusive message"
                          >
                            <Flag size={11} /> Report
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            <form className="chat-composer" onSubmit={handleSend}>
              <label htmlFor="chat-input" className="sr-only">Write a message</label>
              <input
                id="chat-input"
                type="text"
                className="form-input"
                maxLength={2000}
                placeholder="Write a message..."
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                disabled={sending}
              />
              <button type="submit" className="btn btn-primary" disabled={sending || !draft.trim()}>
                <Send size={16} aria-hidden="true" />
                Send
              </button>
            </form>
          </section>
        </div>
      )}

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
