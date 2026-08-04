import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

/**
 * TeamChatSidebar — A reusable component for Team Chat
 * Used in:
 *   - LFGDetails.jsx (chatType="lfg")
 *   - CasualTeamDetails.jsx (chatType="casualTeam")
 *   - TournamentTeamDetails.jsx (chatType="team")
 */
const TeamChatSidebar = ({ chatType, teamId, gameProfileId, title }) => {
  const { user: currentUser } = useAuth();
  const [messages, setMessages] = useState([]);
  const [newMsgContent, setNewMsgContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [conversationId, setConversationId] = useState(null);
  
  const chatEndRef = useRef(null);

  // ─── 1. Determine or Fetch Conversation (for Casual and Tournament) ────────
  const locateConversation = useCallback(async () => {
    if (chatType === 'lfg') return; // LFG uses direct URL
    try {
      const res = await api.get('/chat/conversations');
      if (res.data?.data) {
        const match = res.data.data.find(c => {
          if (chatType === 'casualTeam') return c.casualTeam?._id === teamId;
          if (chatType === 'team') return c.team?._id === teamId;
          return false;
        });
        if (match) {
          setConversationId(match.conversationId);
        }
      }
    } catch (e) {
      console.error('Failed to locate team conversation:', e);
    }
  }, [chatType, teamId]);

  useEffect(() => {
    if (chatType !== 'lfg') {
      locateConversation().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [chatType, teamId, locateConversation]);

  // ─── 2. Fetch Messages ─────────────────────────────────────────────────────
  const fetchMessages = useCallback(async () => {
    try {
      if (chatType === 'lfg') {
        const res = await api.get(`/game/${gameProfileId}/lfg/${teamId}/chat`);
        if (res.data?.data) {
          setMessages(res.data.data);
        }
      } else if (conversationId) {
        const res = await api.get(`/chat/conversations/${conversationId}/messages?page=1&limit=30`);
        if (res.data?.data?.messages) {
          setMessages([...res.data.data.messages].reverse());
        }
      }
    } catch (e) {
      console.error('Failed to fetch chat messages:', e);
    }
  }, [chatType, gameProfileId, teamId, conversationId]);

  // Polling messages
  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 4000);
    return () => clearInterval(interval);
  }, [fetchMessages]);

  // Scroll to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ─── 3. Send Message ───────────────────────────────────────────────────────
  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMsgContent.trim()) return;

    try {
      if (chatType === 'lfg') {
        const res = await api.post(`/game/${gameProfileId}/lfg/${teamId}/chat`, {
          content: newMsgContent.trim()
        });
        if (res.data?.data) {
          setMessages(prev => [...prev, res.data.data]);
          setNewMsgContent('');
        }
      } else if (conversationId) {
        const res = await api.post(`/chat/conversations/${conversationId}/messages`, {
          content: newMsgContent.trim()
        });
        if (res.data?.data) {
          setMessages(prev => [...prev, res.data.data]);
          setNewMsgContent('');
        }
      }
    } catch (err) {
      console.error('Failed to send message:', err);
    }
  };

  const getHeaderLabel = () => {
    if (chatType === 'lfg') return 'LOBBY CHAT';
    if (chatType === 'casualTeam') return 'SQUAD CHAT';
    return 'TEAM CHAT';
  };

  return (
    <div className="glass-panel" style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      border: '1px solid rgba(0,245,212,0.18)',
      boxShadow: '0 0 24px rgba(0,245,212,0.06), 0 8px 32px rgba(0,0,0,0.4)',
      height: '100%',
    }}>
      {/* Chat Header */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid var(--border-glass)',
        background: 'linear-gradient(135deg, rgba(0,245,212,0.07), rgba(0,187,249,0.05))',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: 8, height: 8, borderRadius: '50%',
            background: 'var(--accent-cyan)',
            boxShadow: '0 0 8px var(--accent-cyan)',
            animation: 'pulseGlowCyan 2s infinite',
          }} />
          <h4 style={{ margin: 0, color: 'var(--accent-cyan)', fontSize: '13px', fontWeight: '800', letterSpacing: '1.5px' }}>
            {getHeaderLabel()}
          </h4>
        </div>
        <p style={{ margin: '4px 0 0 18px', fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {title || 'Loading...'}
        </p>
      </div>

      {/* Messages Area */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}>
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[1, 2, 3].map(i => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: i % 2 === 0 ? 'flex-end' : 'flex-start' }}>
                <div className="skeleton" style={{ width: i % 2 === 0 ? '60%' : '70%', height: 36, borderRadius: 12 }} />
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="empty-state" style={{ flex: 1, padding: '30px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
            <div className="empty-state-icon" style={{ fontSize: '32px', marginBottom: '8px' }}>💬</div>
            <p className="empty-state-title" style={{ fontSize: '13px', margin: '0 0 4px', fontWeight: '700' }}>No messages yet</p>
            <p className="empty-state-subtitle" style={{ fontSize: '11px', margin: 0, color: 'var(--text-muted)' }}>Be the first to say something!</p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isMe = msg.sender?._id === currentUser?._id;
            const prevMsg = messages[index - 1];
            const showSenderName = !isMe && (!prevMsg || prevMsg.sender?._id !== msg.sender?._id);

            return (
              <div key={index} style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: isMe ? 'flex-end' : 'flex-start',
                alignSelf: isMe ? 'flex-end' : 'flex-start',
                maxWidth: '82%',
              }}>
                {showSenderName && (
                  <span style={{ fontSize: '10px', color: 'rgba(157,78,221,0.8)', marginBottom: '3px', marginLeft: '4px', fontWeight: '700' }}>
                    {msg.sender?.username}
                  </span>
                )}
                <div style={{
                  background: isMe
                    ? 'linear-gradient(135deg, var(--accent-purple), #7b2cbf)'
                    : 'rgba(255,255,255,0.06)',
                  padding: '8px 12px',
                  borderRadius: isMe ? '12px 12px 3px 12px' : '12px 12px 12px 3px',
                  fontSize: '13px',
                  color: '#fff',
                  border: isMe ? 'none' : '1px solid var(--border-glass)',
                  wordBreak: 'break-word',
                  boxShadow: isMe ? '0 2px 10px rgba(157,78,221,0.3)' : 'none',
                  lineHeight: '1.5',
                }}>
                  {msg.content}
                </div>
              </div>
            );
          })
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Message Input */}
      <form onSubmit={sendMessage} style={{
        padding: '12px 16px',
        borderTop: '1px solid var(--border-glass)',
        display: 'flex',
        gap: '8px',
        flexShrink: 0,
        background: 'rgba(0,0,0,0.15)',
      }}>
        <input
          type="text"
          className="glass-input"
          placeholder="Send a message..."
          value={newMsgContent}
          onChange={e => setNewMsgContent(e.target.value)}
          style={{ flex: 1, padding: '8px 12px', borderRadius: '20px', fontSize: '13px' }}
        />
        <button
          type="submit"
          className="btn-cyan"
          style={{ borderRadius: '50%', width: '36px', height: '36px', padding: 0, flexShrink: 0, fontSize: '16px' }}
        >
          ›
        </button>
      </form>
    </div>
  );
};

export default TeamChatSidebar;
