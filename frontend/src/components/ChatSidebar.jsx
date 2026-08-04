import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useGame } from '../context/GameContext';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import api from '../api/axios';

/**
 * ChatSidebar — supports two modes:
 *   mode="private"  → Friends page: shows a conversation list, user picks a DM
 *   mode="group"    → Team details pages: auto-selects team conversation, no list, no back button
 */
const ChatSidebar = ({ mode = 'private' }) => {
  const { user } = useAuth();
  const { chatTarget, clearChatTarget } = useChat();

  const [conversations, setConversations] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [loadingConvs, setLoadingConvs] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const messageEndRef = useRef(null);
  const inputRef = useRef(null);

  // ─── Load all conversations ───────────────────────────────────────────────
  const loadConversations = useCallback(async () => {
    try {
      const res = await api.get('/chat/conversations');
      if (res.data?.data) {
        setConversations(res.data.data);
        return res.data.data;
      }
    } catch (e) {
      console.error('loadConversations:', e);
    }
    return [];
  }, []);

  useEffect(() => {
    setLoadingConvs(true);
    loadConversations().finally(() => setLoadingConvs(false));
    const id = setInterval(loadConversations, 10_000);
    return () => clearInterval(id);
  }, [loadConversations]);

  // ─── chatTarget handler ───────────────────────────────────────────────────
  useEffect(() => {
    if (!chatTarget) return;

    const handle = async () => {
      const { type, id } = chatTarget;
      let convs = conversations;

      const findMatch = (list) => {
        if (type === 'friend')     return list.find(c => c.chatType === 'one-to-one' && c.friend?._id === id);
        if (type === 'casualTeam') return list.find(c => c.casualTeam?._id === id);
        if (type === 'team')       return list.find(c => c.team?._id === id);
        return null;
      };

      let match = findMatch(convs);

      // For friend DMs: create a conversation if it doesn't exist yet
      if (!match && type === 'friend') {
        try {
          await api.post('/chat/messages', {
            receiverId: id,
            content: "👋 Hey! Let's squad up!",
          });
          convs = await loadConversations();
          match = findMatch(convs);
        } catch (e) {
          console.error('Failed to create DM:', e);
        }
      }

      if (match) {
        await selectConversation(match);
      } else if (type !== 'friend') {
        // Team conv might not exist yet — retry after a short delay
        setTimeout(async () => {
          const fresh = await loadConversations();
          const m = findMatch(fresh);
          if (m) selectConversation(m);
        }, 1200);
      }

      clearChatTarget();
    };

    handle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatTarget]);

  // ─── Select conversation & load messages ──────────────────────────────────
  const selectConversation = useCallback(async (conv) => {
    setSelectedConv(conv);
    setMessages([]);
    setLoadingHistory(true);
    try {
      const res = await api.get(`/chat/conversations/${conv.conversationId}/messages?page=1&limit=30`);
      if (res.data?.data) {
        setMessages([...res.data.data.messages].reverse());
      }
    } catch (e) {
      console.error('selectConversation:', e);
    } finally {
      setLoadingHistory(false);
      setTimeout(scrollToBottom, 120);
    }
  }, []);

  // ─── Poll messages for current conversation ───────────────────────────────
  useEffect(() => {
    if (!selectedConv) return;
    const id = setInterval(async () => {
      try {
        const res = await api.get(`/chat/conversations/${selectedConv.conversationId}/messages?page=1&limit=30`);
        if (res.data?.data) {
          setMessages([...res.data.data.messages].reverse());
        }
      } catch (e) { /* silent */ }
    }, 4_000);
    return () => clearInterval(id);
  }, [selectedConv]);

  const scrollToBottom = () => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => { scrollToBottom(); }, [messages]);

  // ─── Send message ─────────────────────────────────────────────────────────
  const handleSend = async (e) => {
    e.preventDefault();
    if (!messageText.trim() || !selectedConv) return;
    try {
      let res;
      if (selectedConv.chatType === 'one-to-one') {
        res = await api.post('/chat/messages', {
          receiverId: selectedConv.friend._id,
          content: messageText,
        });
      } else {
        res = await api.post(`/chat/conversations/${selectedConv.conversationId}/messages`, {
          content: messageText,
        });
      }
      if (res.data?.data) {
        setMessages(prev => [...prev, res.data.data]);
        setMessageText('');
        setTimeout(scrollToBottom, 80);
        loadConversations();
      }
    } catch (e) {
      console.error('handleSend:', e);
    }
  };

  // ─── Display helpers ──────────────────────────────────────────────────────
  const getConvTitle = (conv) => {
    if (conv.chatType === 'one-to-one') return `@${conv.friend.username}`;
    if (conv.casualTeam) return conv.casualTeam.name;
    if (conv.team) return conv.team.name;
    return 'Group Chat';
  };

  const getConvSubtitle = (conv) => {
    if (conv.chatType === 'one-to-one') return 'Direct Message';
    if (conv.casualTeam) return 'Casual Squad';
    if (conv.team) return 'Tournament Team';
    return 'Group';
  };

  const getConvAvatar = (conv) => {
    if (conv.chatType === 'one-to-one') {
      return conv.friend.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${conv.friend.username}`;
    }
    return `https://api.dicebear.com/7.x/identicon/svg?seed=${conv.conversationId}`;
  };

  const getConvIcon = (conv) => {
    if (conv.chatType === 'one-to-one') return null;
    if (conv.casualTeam) return '🎮';
    if (conv.team) return '🏆';
    return '💬';
  };

  const sidebarStyle = {
    width: '300px',
    borderLeft: '1px solid var(--border-glass)',
    background: 'linear-gradient(180deg, rgba(10,10,18,0.98) 0%, rgba(14,12,22,0.98) 100%)',
    display: 'flex',
    flexDirection: 'column',
    height: 'calc(100vh - 62px)',
    boxSizing: 'border-box',
    flexShrink: 0,
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // GROUP MODE — no conversation list, just auto-selected team chat
  // ═══════════════════════════════════════════════════════════════════════════
  if (mode === 'group') {
    return (
      <div style={sidebarStyle}>
        {!selectedConv ? (
          /* Waiting placeholder */
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <div style={{
              padding: '16px 18px',
              borderBottom: '1px solid var(--border-glass)',
              background: 'linear-gradient(135deg, rgba(0,245,212,0.07), rgba(0,187,249,0.04))',
              flexShrink: 0,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{
                  width: 8, height: 8, borderRadius: '50%',
                  background: 'var(--accent-cyan)',
                  boxShadow: '0 0 8px var(--accent-cyan)',
                  animation: 'pulseGlowCyan 2s infinite',
                }} />
                <h4 style={{ margin: 0, color: 'var(--accent-cyan)', fontSize: '12px', fontWeight: '800', letterSpacing: '1.5px' }}>
                  TEAM CHAT
                </h4>
              </div>
            </div>
            <div style={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
              <div className="empty-state">
                <div className="empty-state-icon" style={{ fontSize: '32px' }}>💬</div>
                <p className="empty-state-title" style={{ fontSize: '13px' }}>Open Team Chat</p>
                <p className="empty-state-subtitle" style={{ fontSize: '11px' }}>
                  Click the chat button above to view your team's conversation.
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Group chat — no back button */
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <div style={{
              padding: '12px 16px',
              borderBottom: '1px solid var(--border-glass)',
              display: 'flex', alignItems: 'center', gap: '10px',
              background: 'linear-gradient(135deg, rgba(0,245,212,0.07), rgba(0,187,249,0.04))',
              flexShrink: 0,
            }}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                background: 'var(--accent-cyan)',
                boxShadow: '0 0 8px var(--accent-cyan)',
                animation: 'pulseGlowCyan 2s infinite',
                flexShrink: 0,
              }} />
              <img
                src={getConvAvatar(selectedConv)}
                alt=""
                style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(255,255,255,0.08)', border: '2px solid rgba(0,245,212,0.25)' }}
              />
              <div style={{ flexGrow: 1, minWidth: 0 }}>
                <div style={{ fontWeight: '700', fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: '#fff' }}>
                  {getConvTitle(selectedConv)}
                </div>
                <div style={{ fontSize: '10px', color: 'var(--accent-cyan)', fontWeight: '600' }}>
                  {getConvSubtitle(selectedConv)}
                </div>
              </div>
            </div>

            <MessagesArea messages={messages} loadingHistory={loadingHistory} user={user} messageEndRef={messageEndRef} />
            <MessageInput messageText={messageText} setMessageText={setMessageText} handleSend={handleSend} inputRef={inputRef} />
          </div>
        )}
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PRIVATE MODE — conversation list → select a DM (Friends page)
  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <div style={sidebarStyle}>
      {!selectedConv ? (
        /* Conversations List */
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div style={{
            padding: '16px 18px',
            borderBottom: '1px solid var(--border-glass)',
            background: 'linear-gradient(135deg, rgba(157,78,221,0.08), rgba(0,245,212,0.04))',
            flexShrink: 0,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '14px' }}>💬</span>
              <h4 style={{ margin: 0, color: 'var(--accent-purple-glow)', fontSize: '12px', fontWeight: '800', letterSpacing: '1.5px' }}>
                CONVERSATIONS
              </h4>
              {conversations.length > 0 && (
                <span style={{
                  marginLeft: 'auto',
                  background: 'rgba(157,78,221,0.2)',
                  color: 'var(--accent-purple-glow)',
                  border: '1px solid rgba(157,78,221,0.3)',
                  fontSize: '10px', fontWeight: '800',
                  padding: '1px 7px', borderRadius: '10px',
                }}>
                  {conversations.length}
                </span>
              )}
            </div>
          </div>

          <div style={{ flexGrow: 1, overflowY: 'auto', padding: '10px 8px' }}>
            {loadingConvs && conversations.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '8px 4px' }}>
                {[1, 2, 3].map(i => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px' }}>
                    <div className="skeleton" style={{ width: 38, height: 38, borderRadius: '50%', flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <div className="skeleton skeleton-text" style={{ width: '60%', marginBottom: 6 }} />
                      <div className="skeleton skeleton-text" style={{ width: '80%', height: 10 }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <div className="empty-state" style={{ padding: '40px 16px' }}>
                <div className="empty-state-icon" style={{ fontSize: '36px' }}>💬</div>
                <p className="empty-state-title" style={{ fontSize: '13px' }}>No conversations yet</p>
                <p className="empty-state-subtitle" style={{ fontSize: '11px' }}>Add friends or join a squad to start chatting!</p>
              </div>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.conversationId}
                  onClick={() => selectConversation(conv)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '10px',
                    padding: '10px 12px', borderRadius: '10px', cursor: 'pointer',
                    transition: 'all 0.2s ease', marginBottom: '4px',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid transparent',
                    position: 'relative',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = 'rgba(157,78,221,0.1)';
                    e.currentTarget.style.borderColor = 'rgba(157,78,221,0.2)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
                    e.currentTarget.style.borderColor = 'transparent';
                  }}
                >
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <img
                      src={getConvAvatar(conv)}
                      alt=""
                      style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'rgba(255,255,255,0.08)', border: '2px solid rgba(157,78,221,0.2)' }}
                    />
                    {getConvIcon(conv) && (
                      <span style={{ position: 'absolute', bottom: -2, right: -2, fontSize: '12px', background: 'rgba(10,10,18,0.9)', borderRadius: '50%', width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {getConvIcon(conv)}
                      </span>
                    )}
                  </div>

                  <div style={{ flexGrow: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: '700', fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '140px' }}>
                        {getConvTitle(conv)}
                      </span>
                      {conv.unreadCount > 0 && (
                        <span style={{
                          background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-cyan-glow))',
                          color: '#0b0a0f', fontSize: '10px', fontWeight: '800',
                          padding: '2px 7px', borderRadius: '10px', flexShrink: 0,
                        }}>
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '10px', color: 'rgba(157,78,221,0.7)', fontWeight: '600' }}>{getConvSubtitle(conv)}</span>
                    </div>
                    {conv.lastMessage && (
                      <p style={{ margin: '2px 0 0', fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {conv.lastMessage.content}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        /* DM Chat View */
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div style={{
            padding: '12px 16px',
            borderBottom: '1px solid var(--border-glass)',
            display: 'flex', alignItems: 'center', gap: '10px',
            background: 'linear-gradient(135deg, rgba(157,78,221,0.08), rgba(0,245,212,0.04))',
            flexShrink: 0,
          }}>
            <button
              onClick={() => setSelectedConv(null)}
              style={{
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid var(--border-glass)',
                color: 'var(--accent-cyan)',
                fontSize: '14px', cursor: 'pointer',
                padding: '4px 10px', borderRadius: '6px',
                transition: 'all 0.2s ease', flexShrink: 0,
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
            >
              ←
            </button>
            <img
              src={getConvAvatar(selectedConv)}
              alt=""
              style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(255,255,255,0.08)', border: '2px solid rgba(157,78,221,0.3)' }}
            />
            <div style={{ flexGrow: 1, minWidth: 0 }}>
              <div style={{ fontWeight: '700', fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {getConvTitle(selectedConv)}
              </div>
              <div style={{ fontSize: '10px', color: 'var(--accent-cyan)', fontWeight: '600' }}>
                {getConvSubtitle(selectedConv)}
              </div>
            </div>
          </div>

          <MessagesArea messages={messages} loadingHistory={loadingHistory} user={user} messageEndRef={messageEndRef} />
          <MessageInput messageText={messageText} setMessageText={setMessageText} handleSend={handleSend} inputRef={inputRef} />
        </div>
      )}
    </div>
  );
};

// ─── Shared sub-components ────────────────────────────────────────────────────

const MessagesArea = ({ messages, loadingHistory, user, messageEndRef }) => (
  <div style={{ flexGrow: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
    {loadingHistory ? (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {[1, 2, 3].map(i => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: i % 2 === 0 ? 'flex-end' : 'flex-start' }}>
            <div className="skeleton" style={{ width: i % 2 === 0 ? '60%' : '70%', height: 36, borderRadius: 12 }} />
          </div>
        ))}
      </div>
    ) : messages.length === 0 ? (
      <div className="empty-state" style={{ flex: 1, padding: '30px 16px' }}>
        <div className="empty-state-icon" style={{ fontSize: '32px' }}>✉️</div>
        <p className="empty-state-title" style={{ fontSize: '13px' }}>No messages yet</p>
        <p className="empty-state-subtitle" style={{ fontSize: '11px' }}>Start the conversation!</p>
      </div>
    ) : (
      messages.map((msg, index) => {
        const isMe = msg.sender?._id === user?._id;
        const prevMsg = messages[index - 1];
        const showSenderName = !isMe && (!prevMsg || prevMsg.sender?._id !== msg.sender?._id);

        return (
          <div
            key={msg._id || index}
            style={{
              display: 'flex', flexDirection: 'column',
              alignItems: isMe ? 'flex-end' : 'flex-start',
              maxWidth: '86%',
              alignSelf: isMe ? 'flex-end' : 'flex-start',
            }}
          >
            {showSenderName && (
              <span style={{ fontSize: '10px', color: 'rgba(157,78,221,0.8)', marginBottom: '3px', marginLeft: '4px', fontWeight: '700' }}>
                {msg.sender?.username}
              </span>
            )}
            <div style={{
              background: isMe
                ? 'linear-gradient(135deg, #00E5FF, #00BBF9)'
                : 'rgba(255,255,255,0.07)',
              color: isMe ? '#000' : '#fff',
              padding: '9px 13px',
              borderRadius: isMe ? '14px 14px 3px 14px' : '14px 14px 14px 3px',
              fontSize: '13px',
              fontWeight: isMe ? '600' : '400',
              border: isMe ? 'none' : '1px solid rgba(255,255,255,0.08)',
              wordBreak: 'break-word',
              lineHeight: '1.5',
              boxShadow: isMe ? '0 2px 12px rgba(0,229,255,0.3)' : 'none',
            }}>
              {msg.content}
            </div>
          </div>
        );
      })
    )}
    <div ref={messageEndRef} />
  </div>
);

const MessageInput = ({ messageText, setMessageText, handleSend, inputRef }) => (
  <form onSubmit={handleSend} style={{
    padding: '12px 14px',
    borderTop: '1px solid var(--border-glass)',
    display: 'flex', gap: '8px',
    background: 'rgba(0,0,0,0.2)',
    flexShrink: 0,
  }}>
    <input
      ref={inputRef}
      type="text"
      className="glass-input"
      placeholder="Send message..."
      value={messageText}
      onChange={e => setMessageText(e.target.value)}
      style={{ flexGrow: 1, padding: '8px 14px', borderRadius: '20px', fontSize: '13px' }}
    />
    <button
      type="submit"
      className="btn-cyan"
      style={{ borderRadius: '50%', width: '36px', height: '36px', padding: 0, flexShrink: 0, fontSize: '18px', lineHeight: 1 }}
    >
      ›
    </button>
  </form>
);

export default ChatSidebar;
