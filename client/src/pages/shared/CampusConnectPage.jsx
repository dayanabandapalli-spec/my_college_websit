import { useEffect, useRef, useState, useCallback } from 'react';
import { Send, Search, ArrowLeft, MessageSquare, Users } from 'lucide-react';
import api, { formatDateTime, getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Avatar from '../../components/Avatar';

export default function CampusConnectPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('chats');
  const [conversations, setConversations] = useState([]);
  const [directory, setDirectory] = useState([]);
  const [search, setSearch] = useState('');
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  const loadConversations = useCallback(async () => {
    try {
      const { data } = await api.get('/chat/conversations');
      setConversations(data);
    } catch {
      // ignore transient poll failure
    }
  }, []);

  const loadUsers = useCallback(async (q = '') => {
    try {
      const { data } = await api.get('/chat/users', { params: { search: q || undefined } });
      setDirectory(data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }, [toast]);

  const loadMessages = useCallback(async (convId) => {
    try {
      const { data } = await api.get(`/chat/messages/${convId}`);
      setMessages(data);
      loadConversations();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }, [loadConversations, toast]);

  useEffect(() => {
    loadConversations();
    loadUsers();
  }, [loadConversations, loadUsers]);

  // Light polling every 6s for near-real-time updates
  useEffect(() => {
    const timer = setInterval(() => {
      loadConversations();
      if (activeConv?.id) {
        api.get(`/chat/messages/${activeConv.id}`).then((r) => setMessages(r.data)).catch(() => {});
      }
    }, 6000);
    return () => clearInterval(timer);
  }, [activeConv?.id, loadConversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const openConversation = (conv) => {
    setActiveConv(conv);
    loadMessages(conv.id);
  };

  const startChatWithUser = async (peer) => {
    try {
      const { data } = await api.post('/chat/conversations', { recipientId: peer.id });
      const convObj = {
        id: data.conversationId,
        peer_id: peer.id,
        peer_name: peer.full_name,
        peer_role: peer.role,
        peer_avatar: peer.avatar_url,
        peer_department: peer.department_name,
      };
      setActiveConv(convObj);
      setTab('chats');
      await loadMessages(data.conversationId);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!draft.trim() || !activeConv) return;
    setSending(true);
    try {
      const { data } = await api.post('/chat/messages', {
        conversationId: activeConv.id,
        body: draft.trim(),
      });
      setMessages((prev) => [...prev, data]);
      setDraft('');
      loadConversations();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const filteredConversations = conversations.filter((c) =>
    !search.trim() ||
    c.peer_name.toLowerCase().includes(search.toLowerCase()) ||
    (c.peer_department || '').toLowerCase().includes(search.toLowerCase())
  );

  const filteredDirectory = directory.filter((u) =>
    !search.trim() ||
    u.full_name.toLowerCase().includes(search.toLowerCase()) ||
    (u.department_name || '').toLowerCase().includes(search.toLowerCase()) ||
    u.role.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Campus Connect</h1>
          <p>Private, encrypted-in-transit one-to-one messaging between students, faculty, and administration.</p>
        </div>
      </div>

      <div className="chat-shell">
        <aside className={`chat-sidebar${activeConv ? ' hide-mobile' : ''}`}>
          <div style={{ padding: '0.85rem', borderBottom: '1px solid var(--border-color)' }}>
            <div className="flex gap-1 mb-2">
              <button className={`btn btn-sm ${tab === 'chats' ? 'btn-primary' : 'btn-outline'}`} style={{ flex: 1 }} onClick={() => setTab('chats')}>
                <MessageSquare size={14} /> Chats
              </button>
              <button className={`btn btn-sm ${tab === 'people' ? 'btn-primary' : 'btn-outline'}`} style={{ flex: 1 }} onClick={() => setTab('people')}>
                <Users size={14} /> People
              </button>
            </div>
            <div className="input-icon-wrap">
              <Search size={15} className="input-icon" />
              <input
                className="form-control"
                style={{ paddingTop: '0.45rem', paddingBottom: '0.45rem', fontSize: '0.86rem' }}
                placeholder="Search users or chats..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="chat-list">
            {tab === 'chats' ? (
              filteredConversations.length === 0 ? (
                <div style={{ padding: '1.5rem', textAlign: 'center' }} className="text-sm text-muted">
                  No conversations yet. Switch to <strong>People</strong> to start a chat.
                </div>
              ) : (
                filteredConversations.map((c) => (
                  <div
                    key={c.id}
                    className={`chat-item${activeConv?.id === c.id ? ' active' : ''}`}
                    onClick={() => openConversation(c)}
                  >
                    <Avatar name={c.peer_name} src={c.peer_avatar} size={42} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="flex justify-between items-center gap-1">
                        <span className="fw-600 text-sm" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.peer_name}</span>
                        {c.unread_count > 0 && (
                          <span style={{ background: 'var(--royal-600)', color: '#fff', fontSize: '0.7rem', fontWeight: 700, borderRadius: 99, padding: '0.1rem 0.45rem' }}>
                            {c.unread_count}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted" style={{ textTransform: 'capitalize' }}>{c.peer_role} · {c.peer_department}</div>
                      {c.last_message && (
                        <div className="text-xs text-muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2 }}>
                          {c.last_message}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )
            ) : (
              filteredDirectory.map((u) => (
                <div key={u.id} className="chat-item" onClick={() => startChatWithUser(u)}>
                  <Avatar name={u.full_name} src={u.avatar_url} size={40} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="fw-600 text-sm">{u.full_name}</div>
                    <div className="text-xs text-muted" style={{ textTransform: 'capitalize' }}>{u.role} · {u.department_name}</div>
                    <div className="text-xs text-muted">{u.subtitle}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>

        <section className={`chat-main${!activeConv ? ' hide-mobile' : ''}`}>
          {!activeConv ? (
            <div style={{ flex: 1, display: 'grid', placeItems: 'center', padding: '2rem', textAlign: 'center' }}>
              <div>
                <MessageSquare size={46} color="var(--royal-400)" style={{ margin: '0 auto 0.8rem' }} />
                <h3>Select a conversation</h3>
                <p className="text-sm text-muted">Choose an existing chat or pick a student/faculty member under People.</p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2" style={{ padding: '0.85rem 1.1rem', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}>
                <button className="btn btn-ghost btn-icon mobile-menu-btn" onClick={() => setActiveConv(null)} aria-label="Back">
                  <ArrowLeft size={18} />
                </button>
                <Avatar name={activeConv.peer_name} src={activeConv.peer_avatar} size={40} />
                <div>
                  <div className="fw-600 text-sm">{activeConv.peer_name}</div>
                  <div className="text-xs text-muted" style={{ textTransform: 'capitalize' }}>
                    {activeConv.peer_role} · {activeConv.peer_department}
                  </div>
                </div>
              </div>

              <div className="chat-messages">
                {messages.map((m) => {
                  const mine = m.sender_id === user?.id;
                  return (
                    <div key={m.id} className={`msg-bubble ${mine ? 'msg-sent' : 'msg-recv'}`}>
                      <div>{m.body}</div>
                      <div style={{ fontSize: '0.68rem', opacity: 0.78, marginTop: 4, textAlign: mine ? 'right' : 'left' }}>
                        {formatDateTime(m.created_at)} {mine ? (m.is_read ? '· Read' : '· Sent') : ''}
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <form className="chat-input-bar" onSubmit={handleSend}>
                <input
                  className="form-control"
                  placeholder="Write a private message..."
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <button type="submit" className="btn btn-primary" disabled={sending || !draft.trim()}>
                  <Send size={16} /> Send
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
