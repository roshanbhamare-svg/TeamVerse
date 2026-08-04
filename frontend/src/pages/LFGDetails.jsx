import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import TeamChatSidebar from '../components/TeamChatSidebar';

// ── Toast Banner ─────────────────────────────────────────────────────────────
const Toast = ({ message, type = 'success' }) => {
  if (!message) return null;
  const isError = type === 'error';
  return (
    <div style={{
      position: 'fixed', top: '24px', right: '24px', zIndex: 1100,
      background: isError
        ? 'rgba(239, 68, 68, 0.12)'
        : 'linear-gradient(135deg, rgba(0,245,212,0.12), rgba(0,187,249,0.12))',
      border: `1px solid ${isError ? 'rgba(239,68,68,0.5)' : 'var(--accent-cyan)'}`,
      borderRadius: '12px', padding: '14px 22px',
      color: isError ? '#fca5a5' : 'var(--accent-cyan)',
      fontWeight: '700', fontSize: '14px',
      boxShadow: `0 0 24px ${isError ? 'rgba(239,68,68,0.25)' : 'rgba(0,245,212,0.3)'}, 0 8px 24px rgba(0,0,0,0.5)`,
      backdropFilter: 'blur(16px)',
      display: 'flex', alignItems: 'center', gap: '10px',
      animation: 'toastSlideIn 0.35s cubic-bezier(0.34,1.56,0.64,1)',
      maxWidth: '360px',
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
    <div className="modal-overlay">
      <div className="glass-panel modal-content" style={{ width: '100%', maxWidth: '420px', padding: '28px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <h3 className="neon-text-purple" style={{ margin: 0, fontSize: '18px' }}>{title}</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: 0, lineHeight: '1.6' }}>{message}</p>
        <div style={{ display: 'flex', gap: '12px', marginTop: '4px' }}>
          <button className="btn-cyan" onClick={onConfirm} style={{ flex: 1 }}>Confirm</button>
          <button className="btn-secondary" onClick={onCancel} style={{ flex: 1 }}>Cancel</button>
        </div>
      </div>
    </div>
  );
};

// ── Skeleton Row ─────────────────────────────────────────────────────────────
const SkeletonRow = () => (
  <tr>
    <td style={{ padding: '14px 12px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div className="skeleton skeleton-avatar" style={{ width: 34, height: 34, flexShrink: 0 }} />
        <div className="skeleton skeleton-text" style={{ width: 100 }} />
      </div>
    </td>
    <td style={{ padding: '14px 12px' }}><div className="skeleton skeleton-text" style={{ width: 60 }} /></td>
    <td style={{ padding: '14px 12px' }}><div className="skeleton skeleton-text" style={{ width: 80 }} /></td>
    <td style={{ padding: '14px 12px', textAlign: 'right' }}><div className="skeleton skeleton-text" style={{ width: 80, marginLeft: 'auto' }} /></td>
  </tr>
);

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
    setTimeout(() => setToastMsg(''), 3500);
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

  if (loading) return (
    <div style={{ display: 'flex', gap: '24px', animation: 'fadeInUp 0.4s ease' }}>
      {/* Left skeleton */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div className="glass-panel" style={{ padding: '30px' }}>
          <div className="skeleton skeleton-text" style={{ width: '30%', height: 16, marginBottom: 12 }} />
          <div className="skeleton skeleton-text" style={{ width: '65%', height: 28, marginBottom: 10 }} />
          <div className="skeleton skeleton-text" style={{ width: '80%', height: 14 }} />
        </div>
        <div className="glass-panel" style={{ padding: '24px' }}>
          <div className="skeleton skeleton-text" style={{ width: '40%', height: 20, marginBottom: 16 }} />
          {[1,2,3].map(i => (
            <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 14 }}>
              <div className="skeleton skeleton-avatar" style={{ width: 34, height: 34 }} />
              <div className="skeleton skeleton-text" style={{ width: 120 }} />
            </div>
          ))}
        </div>
      </div>
      {/* Right sidebar skeleton */}
      <div style={{ width: 300, flexShrink: 0 }}>
        <div className="glass-panel" style={{ padding: '20px', height: 400 }}>
          <div className="skeleton skeleton-text" style={{ width: '60%', height: 18, marginBottom: 16 }} />
          {[1,2,3,4].map(i => (
            <div key={i} style={{ marginBottom: 12 }}>
              <div className="skeleton skeleton-text" style={{ width: i % 2 === 0 ? '55%' : '70%', marginLeft: i % 2 === 0 ? 'auto' : 0 }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
  if (error) return <div className="glass-panel" style={{ padding: '20px', color: '#fca5a5' }}>{error}</div>;
  if (!post) return null;

  const isLeader = post.leader?._id === currentUser?._id;
  const isMember = post.members?.some(m => m._id === currentUser?._id);
  const canChat = isLeader || isMember;

  const statusColors = {
    Open: { bg: 'rgba(0,245,212,0.12)', color: 'var(--accent-cyan)', border: 'rgba(0,245,212,0.3)' },
    Closed: { bg: 'rgba(239,68,68,0.12)', color: '#fca5a5', border: 'rgba(239,68,68,0.3)' },
    Full: { bg: 'rgba(245,158,11,0.12)', color: '#fbbf24', border: 'rgba(245,158,11,0.3)' },
  };
  const sc = statusColors[post.status] || statusColors.Open;

  return (
    <div style={{ animation: 'fadeInUp 0.35s ease' }}>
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

      {/* ── Two-column layout ─────────────────────────── */}
      <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>

        {/* ── LEFT: Main Content ───────────────────────── */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Header Card */}
          <div className="glass-panel" style={{ padding: '28px 30px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
              <div>
                <span style={{
                  display: 'inline-block',
                  fontSize: '11px', fontWeight: '700', letterSpacing: '1px',
                  background: sc.bg, color: sc.color,
                  border: `1px solid ${sc.border}`,
                  padding: '3px 10px', borderRadius: '20px',
                  marginBottom: '10px'
                }}>
                  ● {post.status.toUpperCase()}
                </span>
                <h2 className="neon-text-purple" style={{ margin: '0 0 6px', fontSize: '22px' }}>{post.title}</h2>
                <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '14px', lineHeight: '1.6' }}>{post.description}</p>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                {isLeader && post.status === 'Open' && (
                  <button className="btn-cyan" onClick={closeLobby} style={{ padding: '8px 16px', fontSize: '12px' }}>CLOSE LOBBY</button>
                )}
                {isLeader && (
                  <button className="btn-danger" onClick={() => triggerConfirm('Delete Lobby', deleteLobby)} style={{ padding: '8px 16px', fontSize: '12px' }}>DELETE LOBBY</button>
                )}
                {!isLeader && isMember && (
                  <button className="btn-danger" onClick={() => triggerConfirm('Leave Lobby', leaveLobby)} style={{ padding: '8px 16px', fontSize: '12px' }}>LEAVE LOBBY</button>
                )}
                {!isLeader && !isMember && (
                  <button className="btn-secondary" onClick={() => triggerConfirm('Cancel Application', cancelApplication)} style={{ padding: '8px 16px', fontSize: '12px' }}>CANCEL APPLICATION</button>
                )}
              </div>
            </div>

            {/* Lobby Info Chips */}
            <div style={{ display: 'flex', gap: '16px', marginTop: '18px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', align: 'center', gap: '6px' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>👑 Leader:</span>
                <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--accent-cyan)' }}>{post.leader?.username}</span>
              </div>
              <div style={{ display: 'flex', align: 'center', gap: '6px' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>👥 Members:</span>
                <span style={{ fontSize: '12px', fontWeight: '700' }}>{post.members?.length || 0} / {post.maxMembers || '?'}</span>
              </div>
            </div>
          </div>

          {/* Pending Applications (Leader only) */}
          {isLeader && applications.length > 0 && (
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h3 className="neon-text-cyan" style={{ margin: '0 0 16px', fontSize: '14px', letterSpacing: '1px' }}>
                PENDING APPLICATIONS
                <span style={{ marginLeft: '8px', background: 'rgba(0,245,212,0.15)', color: 'var(--accent-cyan)', border: '1px solid rgba(0,245,212,0.3)', padding: '1px 8px', borderRadius: '20px', fontSize: '11px' }}>
                  {applications.length}
                </span>
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {applications.map((app) => (
                  <div key={app._id} className="request-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <img
                        src={app.applicant?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${app.applicant?.username}`}
                        alt=""
                        className="avatar"
                        style={{ width: 34, height: 34 }}
                      />
                      <div>
                        <div style={{ fontWeight: '700', fontSize: '14px' }}>{app.applicant?.username}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>wishes to join the lobby</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <button
                        className="btn-ghost"
                        onClick={() => navigate(`/friend-profile/${app.applicant?._id}`)}
                        style={{ padding: '5px 12px', fontSize: '11px' }}
                      >
                        View Profile
                      </button>
                      <button className="btn-cyan" onClick={() => handleApplication(app._id, 'Accepted')} style={{ padding: '6px 12px', fontSize: '11px' }}>Accept</button>
                      <button className="btn-secondary" onClick={() => handleApplication(app._id, 'Rejected')} style={{ padding: '6px 12px', fontSize: '11px' }}>Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Lobby Members */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 className="neon-text-cyan" style={{ margin: '0 0 16px', fontSize: '14px', letterSpacing: '1px' }}>LOBBY PARTICIPANTS</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-glass)' }}>
                    <th style={{ padding: '10px 12px', fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600', letterSpacing: '1px', textTransform: 'uppercase' }}>Player</th>
                    <th style={{ padding: '10px 12px', fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600', letterSpacing: '1px', textTransform: 'uppercase' }}>Role</th>
                    <th style={{ padding: '10px 12px', fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600', letterSpacing: '1px', textTransform: 'uppercase' }}>Discord</th>
                    <th style={{ padding: '10px 12px', fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600', letterSpacing: '1px', textTransform: 'uppercase', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {post.members?.map((member) => {
                    const memberIsLeader = member._id === post.leader?._id;
                    return (
                      <tr key={member._id} className="table-row-hover" style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                        <td style={{ padding: '12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <img
                              src={member.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${member.username}`}
                              alt=""
                              className="avatar"
                              style={{ width: 34, height: 34 }}
                            />
                            <span style={{ fontWeight: '600', fontSize: '14px' }}>{member.username}</span>
                          </div>
                        </td>
                        <td style={{ padding: '12px' }}>
                          <span className={memberIsLeader ? 'badge badge-cyan' : 'badge badge-muted'}>
                            {memberIsLeader ? '👑 Leader' : 'Player'}
                          </span>
                        </td>
                        <td style={{ padding: '12px', fontSize: '13px', color: 'var(--text-muted)' }}>{member.discordUsername || 'N/A'}</td>
                        <td style={{ padding: '12px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                            <button
                              className="btn-ghost"
                              onClick={() => navigate(`/friend-profile/${member._id}`)}
                              style={{ padding: '5px 10px', fontSize: '11px' }}
                            >
                              View Profile
                            </button>
                            {isLeader && !memberIsLeader && (
                              <button
                                className="btn-danger"
                                onClick={() => triggerConfirm(`Remove ${member.username}`, () => removeMember(member._id))}
                                style={{ padding: '5px 10px', fontSize: '11px' }}
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* ── RIGHT: Lobby Chat Sidebar ────────────────── */}
        {canChat && (
          <div style={{
            width: '320px',
            flexShrink: 0,
            position: 'sticky',
            top: '80px',
            height: 'calc(100vh - 110px)',
            display: 'flex',
            flexDirection: 'column',
            animation: 'slideInRight 0.35s ease',
          }}>
            <TeamChatSidebar chatType="lfg" teamId={postId} gameProfileId={gameProfileId} title={post.title} />
          </div>
        )}

        {/* If user cannot chat, show a locked card */}
        {!canChat && (
          <div style={{ width: '280px', flexShrink: 0, animation: 'slideInRight 0.35s ease' }}>
            <div className="glass-panel" style={{ padding: '24px', textAlign: 'center' }}>
              <div style={{ fontSize: '36px', marginBottom: '12px', opacity: 0.5 }}>🔒</div>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: 0 }}>
                Join the lobby to access the lobby chat.
              </p>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default LFGDetails;
