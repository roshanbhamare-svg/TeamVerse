import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

// ── Toast Banner ─────────────────────────────────────────────────────────────
const Toast = ({ message, type = 'success' }) => {
  if (!message) return null;
  const isError = type === 'error';
  return (
    <div style={{
      position: 'fixed', top: '24px', right: '24px', zIndex: 1100,
      background: isError ? 'rgba(239, 68, 68, 0.15)' : 'linear-gradient(135deg, rgba(0, 245, 212, 0.15), rgba(0, 187, 249, 0.15))',
      border: `1px solid ${isError ? 'rgba(239, 68, 68, 0.5)' : 'var(--accent-cyan)'}`,
      borderRadius: '10px', padding: '14px 22px',
      color: isError ? '#fca5a5' : 'var(--accent-cyan)',
      fontWeight: '600', fontSize: '14px',
      boxShadow: `0 0 20px ${isError ? 'rgba(239, 68, 68, 0.2)' : 'rgba(0, 245, 212, 0.3)'}`,
      backdropFilter: 'blur(12px)',
      display: 'flex', alignItems: 'center', gap: '10px',
      animation: 'fadeIn 0.3s ease',
    }}>
      <span style={{ fontSize: '18px' }}>{isError ? '⚠' : '✓'}</span>
      {message}
    </div>
  );
};

// ── Reusable Confirm Modal ───────────────────────────────────────────────────
const ConfirmModal = ({ open, title, message, onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.8)', zIndex: 1050,
      display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px'
    }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: '400px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <h3 className="neon-text-purple" style={{ margin: 0, fontSize: '18px' }}>{title}</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: 0 }}>{message}</p>
        <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
          <button className="btn-cyan" onClick={onConfirm} style={{ flex: 1 }}>Confirm</button>
          <button className="btn-secondary" onClick={onCancel} style={{ flex: 1 }}>Cancel</button>
        </div>
      </div>
    </div>
  );
};

const LFGDetails = () => {
  const { gameProfileId, postId } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState([]);
  const [error, setError] = useState('');

  // Lobby Chat states
  const [chatMessages, setChatMessages] = useState([]);
  const [newMsgContent, setNewMsgContent] = useState('');
  const chatEndRef = useRef(null);

  // Toast / Dialog states
  const [toastMsg, setToastMsg] = useState('');
  const [toastType, setToastType] = useState('success');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToastMsg(msg);
    setToastType(type);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const fetchDetails = async () => {
    try {
      const response = await api.get(`/game/${gameProfileId}/lfg/${postId}`);
      if (response.data && response.data.data) {
        setPost(response.data.data);
      }
      
      const isLeader = response.data.data.leader?._id === currentUser?._id;
      if (isLeader) {
        const appsRes = await api.get(`/game/${gameProfileId}/lfg/${postId}/applications`);
        if (appsRes.data && appsRes.data.data) {
          setApplications(appsRes.data.data);
        }
      }
    } catch (e) {
      console.error(e);
      setError('Failed to load lobby details');
    } finally {
      setLoading(false);
    }
  };

  // Chat message fetch
  const fetchChatMessages = async () => {
    if (!post) return;
    const isLeader = post.leader?._id === currentUser?._id;
    const isMember = post.members?.some(m => m._id === currentUser?._id);
    if (!isLeader && !isMember) return;

    try {
      const res = await api.get(`/game/${gameProfileId}/lfg/${postId}/chat`);
      if (res.data?.data) {
        setChatMessages(res.data.data);
      }
    } catch (e) {
      console.error('Lobby chat error:', e);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [gameProfileId, postId]);

  // Polling chat messages
  useEffect(() => {
    if (!post) return;
    fetchChatMessages();
    const interval = setInterval(fetchChatMessages, 4000);
    return () => clearInterval(interval);
  }, [post]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const sendChatMessage = async (e) => {
    e.preventDefault();
    if (!newMsgContent.trim()) return;
    try {
      const res = await api.post(`/game/${gameProfileId}/lfg/${postId}/chat`, {
        content: newMsgContent.trim()
      });
      if (res.data?.data) {
        setChatMessages(prev => [...prev, res.data.data]);
        setNewMsgContent('');
      }
    } catch (e) {
      showToast('Failed to send message', 'error');
    }
  };

  const handleApplication = async (appId, status) => {
    try {
      await api.put(`/game/${gameProfileId}/lfg/applications/${appId}`, { status });
      showToast(`Application ${status.toLowerCase()} successfully`);
      setApplications(prev => prev.filter(a => a._id !== appId));
      fetchDetails();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to handle application', 'error');
    }
  };

  const removeMember = async (userId) => {
    try {
      await api.post(`/game/${gameProfileId}/lfg/${postId}/remove/${userId}`);
      showToast('Member removed successfully');
      fetchDetails();
    } catch (err) {
      showToast('Failed to remove member', 'error');
    }
  };

  const leaveLobby = async () => {
    try {
      await api.post(`/game/${gameProfileId}/lfg/${postId}/leave`);
      showToast('Left lobby successfully');
      navigate(`/game/${gameProfileId}/lfg`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to leave lobby', 'error');
    }
  };

  const cancelApplication = async () => {
    try {
      await api.post(`/game/${gameProfileId}/lfg/${postId}/cancel-apply`);
      showToast('Application cancelled successfully');
      fetchDetails();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to cancel application', 'error');
    }
  };

  const closeLobby = async () => {
    try {
      await api.post(`/game/${gameProfileId}/lfg/${postId}/close`);
      showToast('Lobby closed successfully');
      fetchDetails();
    } catch (err) {
      showToast('Failed to close lobby', 'error');
    }
  };

  const deleteLobby = async () => {
    try {
      await api.delete(`/game/${gameProfileId}/lfg/${postId}`);
      showToast('Lobby deleted successfully');
      navigate(`/game/${gameProfileId}/lfg`);
    } catch (err) {
      showToast('Failed to delete lobby', 'error');
    }
  };

  const triggerConfirm = (label, handler) => {
    setConfirmAction({ label, handler });
    setConfirmOpen(true);
  };

  if (loading) return <p style={{ color: 'var(--text-muted)' }}>Loading lobby details...</p>;
  if (error) return <div className="glass-panel" style={{ padding: '20px', color: '#fca5a5' }}>{error}</div>;
  if (!post) return null;

  const isLeader = post.leader?._id === currentUser?._id;
  const isMember = post.members?.some(m => m._id === currentUser?._id);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <Toast message={toastMsg} type={toastType} />
      <ConfirmModal
        open={confirmOpen}
        title="Are you sure?"
        message={`Are you sure you want to perform: ${confirmAction?.label}?`}
        onConfirm={() => {
          confirmAction?.handler();
          setConfirmOpen(false);
          setConfirmAction(null);
        }}
        onCancel={() => {
          setConfirmOpen(false);
          setConfirmAction(null);
        }}
      />
      
      {/* Header */}
      <div className="glass-panel" style={{ padding: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <span style={{ fontSize: '11px', background: 'rgba(0, 245, 212, 0.15)', color: 'var(--accent-cyan)', padding: '2px 8px', borderRadius: '4px' }}>
            {post.status.toUpperCase()}
          </span>
          <h2 className="neon-text-purple" style={{ margin: '8px 0 0' }}>{post.title}</h2>
          <p style={{ color: 'var(--text-muted)', margin: '6px 0 0' }}>{post.description}</p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          {isLeader && post.status === 'Open' && (
            <button className="btn-cyan" onClick={closeLobby}>CLOSE LOBBY</button>
          )}
          {isLeader && (
            <button className="btn-danger" onClick={() => triggerConfirm('Delete Lobby', deleteLobby)}>DELETE LOBBY</button>
          )}
          {!isLeader && isMember && (
            <button className="btn-danger" onClick={() => triggerConfirm('Leave Lobby', leaveLobby)}>LEAVE LOBBY</button>
          )}
          {!isLeader && !isMember && (
            <button className="btn-secondary" onClick={() => triggerConfirm('Cancel Application', cancelApplication)}>CANCEL APPLICATION</button>
          )}
        </div>
      </div>

      {/* Pending Applications (Leader only) */}
      {isLeader && applications.length > 0 && (
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 className="neon-text-cyan" style={{ margin: '0 0 16px' }}>PENDING APPLICATIONS ({applications.length})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {applications.map((app) => (
              <div key={app._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px 16px', borderRadius: '6px' }}>
                <span><strong>{app.applicant?.username}</strong> wishes to join the lobby</span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn-cyan" onClick={() => handleApplication(app._id, "Accepted")} style={{ padding: '4px 10px', fontSize: '11px' }}>Accept</button>
                  <button className="btn-secondary" onClick={() => handleApplication(app._id, "Rejected")} style={{ padding: '4px 10px', fontSize: '11px' }}>Reject</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Lobby Members */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 className="neon-text-cyan" style={{ margin: '0 0 16px' }}>LOBBY PARTICIPANTS</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-glass)' }}>
              <th style={{ padding: '12px' }}>Username</th>
              <th style={{ padding: '12px' }}>Role</th>
              <th style={{ padding: '12px' }}>Discord</th>
              <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {post.members?.map((member) => {
              const memberIsLeader = member._id === post.leader?._id;
              return (
                <tr key={member._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                  <td style={{ padding: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <img src={member.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=avatar'} alt="" style={{ width: '32px', height: '32px', borderRadius: '50%' }} />
                    <span>{member.username}</span>
                  </td>
                  <td style={{ padding: '12px' }}>
                    <span style={{ 
                      fontSize: '11px', 
                      background: memberIsLeader ? 'rgba(0, 245, 212, 0.15)' : 'rgba(255,255,255,0.05)', 
                      color: memberIsLeader ? 'var(--accent-cyan)' : 'var(--text-muted)',
                      padding: '2px 8px',
                      borderRadius: '10px'
                    }}>
                      {memberIsLeader ? 'Lobby Leader' : 'Player'}
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>{member.discordUsername || 'N/A'}</td>
                  <td style={{ padding: '12px', textAlign: 'right' }}>
                    {isLeader && !memberIsLeader && (
                      <button className="btn-danger" onClick={() => triggerConfirm(`Remove player ${member.username}`, () => removeMember(member._id))} style={{ padding: '4px 8px', fontSize: '11px' }}>
                        Remove Player
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Lobby Chat (Leader or Members only) */}
      {(isLeader || isMember) && (
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 className="neon-text-cyan" style={{ margin: 0 }}>LOBBY CHAT</h3>
          
          <div style={{
            background: 'rgba(0,0,0,0.2)',
            borderRadius: '8px',
            border: '1px solid var(--border-glass)',
            height: '240px',
            overflowY: 'auto',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            {chatMessages.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center', margin: 'auto' }}>
                No lobby messages yet. Say hi!
              </p>
            ) : (
              chatMessages.map((msg, index) => {
                const isMe = msg.sender?._id === currentUser?._id;
                return (
                  <div key={index} style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isMe ? 'flex-end' : 'flex-start',
                    alignSelf: isMe ? 'flex-end' : 'flex-start',
                    maxWidth: '75%'
                  }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '2px' }}>
                      {msg.sender?.username}
                    </span>
                    <div style={{
                      background: isMe ? 'var(--accent-purple)' : 'rgba(255,255,255,0.06)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      color: '#fff',
                      border: isMe ? 'none' : '1px solid var(--border-glass)'
                    }}>
                      {msg.content}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={sendChatMessage} style={{ display: 'flex', gap: '8px' }}>
            <input 
              type="text" 
              className="glass-input" 
              placeholder="Send lobby message..." 
              value={newMsgContent} 
              onChange={e => setNewMsgContent(e.target.value)} 
              style={{ flex: 1 }}
            />
            <button type="submit" className="btn-cyan">Send</button>
          </form>
        </div>
      )}

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
};

export default LFGDetails;
