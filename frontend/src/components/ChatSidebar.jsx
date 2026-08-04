import React, { useEffect, useState, useRef } from 'react';
import { useGame } from '../context/GameContext';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import api from '../api/axios';

const ChatSidebar = () => {
  const { activeProfile } = useGame();
  const { user } = useAuth();
  const { chatTarget, clearChatTarget } = useChat();
  
  const [conversations, setConversations] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const messageEndRef = useRef(null);

  const loadConversations = async () => {
    try {
      const response = await api.get('/chat/conversations');
      if (response.data && response.data.data) {
        setConversations(response.data.data);
        return response.data.data;
      }
    } catch (e) {
      console.error(e);
    }
    return [];
  };

  useEffect(() => {
    loadConversations();
    // Poll conversations every 10 seconds for real-time list updates
    const interval = setInterval(loadConversations, 10000);
    return () => clearInterval(interval);
  }, []);

  // Listen for programmatic chat targets (e.g. from Friends page chat button)
  useEffect(() => {
    if (!chatTarget) return;

    const handleTargetChat = async () => {
      const { type, id } = chatTarget;
      let match = null;

      if (type === 'friend') {
        // Try to find if conversation exists
        match = conversations.find(c => c.chatType === 'one-to-one' && c.friend?._id === id);
        if (!match) {
          try {
            await api.post('/chat/messages', {
              receiverId: id,
              content: '👋 Hey! Let\'s squad up!'
            });
            const freshConvs = await loadConversations();
            match = freshConvs.find(c => c.chatType === 'one-to-one' && c.friend?._id === id);
          } catch (e) {
            console.error('Failed to create/fetch chat room', e);
          }
        }
      } else if (type === 'casualTeam') {
        match = conversations.find(c => c.casualTeam?._id === id);
      } else if (type === 'team') {
        match = conversations.find(c => c.team?._id === id);
      }

      if (match) {
        selectConversation(match);
      }
      clearChatTarget();
    };

    handleTargetChat();
  }, [chatTarget, conversations]);

  const selectConversation = async (conv) => {
    setSelectedConv(conv);
    setMessages([]);
    setPage(1);
    setHasMore(true);
    setLoadingHistory(true);
    try {
      const response = await api.get(`/chat/conversations/${conv.conversationId}/messages?page=1&limit=20`);
      if (response.data && response.data.data) {
        // Backend returns messages descending; reverse them to display chronologically
        const msgs = [...response.data.data.messages].reverse();
        setMessages(msgs);
        if (response.data.data.currentPage >= response.data.data.totalPages) {
          setHasMore(false);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingHistory(false);
      setTimeout(scrollToBottom, 100);
    }
  };

  // Poll active conversation messages every 4 seconds
  useEffect(() => {
    if (!selectedConv) return;
    const interval = setInterval(async () => {
      try {
        const response = await api.get(`/chat/conversations/${selectedConv.conversationId}/messages?page=1&limit=20`);
        if (response.data && response.data.data) {
          const msgs = [...response.data.data.messages].reverse();
          setMessages(msgs);
        }
      } catch (e) {
        console.error(e);
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [selectedConv]);

  const scrollToBottom = () => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!messageText.trim() || !selectedConv) return;

    try {
      const isOneToOne = selectedConv.chatType === 'one-to-one';
      let response;
      if (isOneToOne) {
        response = await api.post('/chat/messages', {
          receiverId: selectedConv.friend._id,
          content: messageText
        });
      } else {
        response = await api.post(`/chat/conversations/${selectedConv.conversationId}/messages`, {
          content: messageText
        });
      }
      
      if (response.data && response.data.data) {
        setMessages((prev) => [...prev, response.data.data]);
        setMessageText('');
        setTimeout(scrollToBottom, 100);
        loadConversations();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getConvTitle = (conv) => {
    if (conv.chatType === 'one-to-one') {
      return `@${conv.friend.username}`;
    }
    if (conv.casualTeam) return `# ${conv.casualTeam.name} (Casual)`;
    if (conv.team) return `# ${conv.team.name} (Team)`;
    return 'Group Chat';
  };

  const getConvAvatar = (conv) => {
    if (conv.chatType === 'one-to-one') {
      return conv.friend.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=friend';
    }
    return 'https://api.dicebear.com/7.x/identicon/svg?seed=' + conv.conversationId;
  };

  return (
    <div style={{
      width: '320px',
      borderLeft: '1px solid var(--border-glass)',
      background: 'rgba(11, 10, 15, 0.95)',
      display: 'flex',
      flexDirection: 'column',
      height: 'calc(100vh - 60px)',
      boxSizing: 'border-box'
    }}>
      {/* Conversation selector */}
      {!selectedConv ? (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div style={{ padding: '16px', borderBottom: '1px solid var(--border-glass)' }}>
            <h4 style={{ margin: 0, color: 'var(--accent-purple-glow)' }}>CONVERSATIONS</h4>
          </div>
          <div style={{ flexGrow: 1, overflowY: 'auto', padding: '8px' }}>
            {conversations.length === 0 ? (
              <p style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center' }}>
                No active conversations yet. Add a friend or join a squad to chat.
              </p>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.conversationId}
                  onClick={() => selectConversation(conv)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '10px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    marginBottom: '6px',
                    background: 'rgba(255,255,255,0.02)'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(157, 78, 221, 0.1)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                >
                  <img
                    src={getConvAvatar(conv)}
                    alt=""
                    style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)' }}
                  />
                  <div style={{ flexGrow: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: '600', fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {getConvTitle(conv)}
                      </span>
                      {conv.unreadCount > 0 && (
                        <span style={{
                          background: 'var(--accent-cyan)',
                          color: '#0b0a0f',
                          fontSize: '10px',
                          fontWeight: '800',
                          padding: '1px 6px',
                          borderRadius: '10px'
                        }}>
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                    {conv.lastMessage && (
                      <p style={{
                        margin: '2px 0 0',
                        fontSize: '11px',
                        color: 'var(--text-muted)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}>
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
        /* Message Area */
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div style={{
            padding: '12px 16px',
            borderBottom: '1px solid var(--border-glass)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            background: 'rgba(0,0,0,0.2)'
          }}>
            <button
              onClick={() => setSelectedConv(null)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent-cyan)',
                fontSize: '16px',
                cursor: 'pointer',
                padding: '0 4px 0 0'
              }}
            >
              &larr;
            </button>
            <img
              src={getConvAvatar(selectedConv)}
              alt=""
              style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)' }}
            />
            <span style={{ fontWeight: '600', fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {getConvTitle(selectedConv)}
            </span>
          </div>

          <div style={{ flexGrow: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {loadingHistory ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '12px', textAlign: 'center' }}>Loading history...</p>
            ) : messages.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '12px', textAlign: 'center', marginTop: 'auto' }}>
                No messages yet. Send a message to start!
              </p>
            ) : (
              messages.map((msg, index) => {
                const isMe = msg.sender?._id === user?._id;
                return (
                  <div key={index} style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isMe ? 'flex-end' : 'flex-start',
                    maxWidth: '85%',
                    alignSelf: isMe ? 'flex-end' : 'flex-start'
                  }}>
                    {!isMe && (
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '4px', marginLeft: '4px' }}>
                        {msg.sender?.username}
                      </span>
                    )}
                    <div style={{
                      background: isMe ? 'var(--accent-purple)' : 'rgba(255, 255, 255, 0.07)',
                      color: '#fff',
                      padding: '8px 12px',
                      borderRadius: '10px',
                      fontSize: '13px',
                      border: isMe ? 'none' : '1px solid var(--border-glass)',
                      wordBreak: 'break-word'
                    }}>
                      {msg.content}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messageEndRef} />
          </div>

          <form onSubmit={handleSend} style={{ padding: '12px', borderTop: '1px solid var(--border-glass)', display: 'flex', gap: '8px' }}>
            <input
              type="text"
              className="glass-input"
              placeholder="Send message..."
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              style={{ flexGrow: 1, padding: '8px 12px', borderRadius: '20px' }}
            />
            <button type="submit" className="btn-cyan" style={{ borderRadius: '50%', width: '36px', height: '36px', padding: 0 }}>
              &gt;
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default ChatSidebar;
