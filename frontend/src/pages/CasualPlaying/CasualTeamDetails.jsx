import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import TeamChatSidebar from '../../components/TeamChatSidebar';

// ── Toast Banner ─────────────────────────────────────────────────────────────
const Toast = ({ message, type = 'success' }) => {
  if (!message) return null;
  const isError = type === 'error';
  return (
    <div style={{
      position: 'fixed', top: '24px', right: '24px', zIndex: 1100,
      background: isError
        ? 'rgba(239,68,68,0.12)'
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

const CasualTeamDetails = () => {
  const { gameProfileId, teamId } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const { socket, openChatWithTeam } = useChat();

  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [friends, setFriends] = useState([]);
  const [invitesModalOpen, setInvitesModalOpen] = useState(false);
  const [invitesLoading, setInvitesLoading] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);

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
      const response = await api.get(`/game/${gameProfileId}/casual-team/${teamId}`);
      if (response.data && response.data.data) {
        setTeam(response.data.data);
      }
    } catch (e) {
      console.error(e);
      setError('Failed to load team details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [gameProfileId, teamId]);

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    setUploadingLogo(true);
    try {
      const response = await api.post(`/upload/casual-team/${teamId}/logo`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setTeam(prev => ({ ...prev, logo: response.data.data.logo }));
      showToast('Logo uploaded successfully!');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to upload logo', 'error');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  useEffect(() => {
    if (!socket) return;
    const handlePresenceUpdate = ({ userId, status }) => {
      setTeam(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          members: prev.members.map(m => 
            m.user._id === userId ? { ...m, isOnline: status === 'online' } : m
          )
        };
      });
    };
    socket.on('presence:update', handlePresenceUpdate);
    return () => socket.off('presence:update', handlePresenceUpdate);
  }, [socket]);

  const loadFriendsToInvite = async () => {
    setInvitesLoading(true);
    try {
      const response = await api.get(`/game/${gameProfileId}/friend`);
      if (response.data && response.data.data) {
        setFriends(response.data.data);
      }
      setInvitesModalOpen(true);
    } catch (e) {
      showToast('Failed to load friends list', 'error');
    } finally {
      setInvitesLoading(false);
    }
  };

  const invitePlayer = async (friendId) => {
    try {
      await api.post(`/game/${gameProfileId}/casual-team/${teamId}/invite`, {
        userIds: [friendId]
      });
      showToast('Invitation sent successfully!');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send invitation', 'error');
    }
  };

  const removeMember = async (memberUserId) => {
    try {
      await api.post(`/game/${gameProfileId}/casual-team/${teamId}/remove-member`, {
        userId: memberUserId
      });
      showToast('Player removed successfully');
      fetchDetails();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to remove member', 'error');
    }
  };

  const promoteMember = async (memberUserId) => {
    try {
      await api.post(`/game/${gameProfileId}/casual-team/${teamId}/promote`, {
        userId: memberUserId
      });
      showToast('Player promoted to Co-Leader');
      fetchDetails();
    } catch (err) {
      showToast('Failed to promote player', 'error');
    }
  };

  const demoteMember = async (memberUserId) => {
    try {
      await api.post(`/game/${gameProfileId}/casual-team/${teamId}/demote`, {
        userId: memberUserId
      });
      showToast('Player demoted to Member');
      fetchDetails();
    } catch (err) {
      showToast('Failed to demote player', 'error');
    }
  };

  const transferLeadership = async (memberUserId) => {
    try {
      await api.post(`/game/${gameProfileId}/casual-team/${teamId}/transfer`, {
        userId: memberUserId
      });
      showToast('Leadership transferred successfully');
      setTransferModalOpen(false);
      fetchDetails();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to transfer leadership', 'error');
    }
  };

  const deleteTeam = async () => {
    try {
      await api.delete(`/game/${gameProfileId}/casual-team/${teamId}`);
      showToast('Team deleted successfully');
      navigate(`/game/${gameProfileId}/casual-playing`);
    } catch (err) {
      showToast('Failed to delete team', 'error');
    }
  };

  const leaveTeam = async () => {
    try {
      await api.post(`/game/${gameProfileId}/casual-team/${teamId}/leave`);
      showToast('Left team successfully');
      navigate(`/game/${gameProfileId}/casual-playing`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to leave team', 'error');
    }
  };

  const triggerConfirm = (label, handler) => {
    setConfirmAction({ label, handler });
    setConfirmOpen(true);
  };

  if (loading) return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeInUp 0.4s ease' }}>
      <div className="glass-panel" style={{ padding: '30px' }}>
        <div className="skeleton skeleton-text" style={{ width: '45%', height: 28, marginBottom: 12 }} />
        <div className="skeleton skeleton-text" style={{ width: '65%', height: 14, marginBottom: 8 }} />
        <div className="skeleton skeleton-text" style={{ width: '35%', height: 14 }} />
      </div>
      <div className="glass-panel" style={{ padding: '24px' }}>
        <div className="skeleton skeleton-text" style={{ width: '30%', height: 18, marginBottom: 16 }} />
        {[1,2,3].map(i => (
          <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 14, padding: '4px 0' }}>
            <div className="skeleton skeleton-avatar" style={{ width: 36, height: 36, flexShrink: 0 }} />
            <div className="skeleton skeleton-text" style={{ width: 120 }} />
          </div>
        ))}
      </div>
    </div>
  );
  if (error) return <div className="glass-panel" style={{ padding: '20px', color: '#fca5a5' }}>{error}</div>;
  if (!team) return null;

  const currentMemberInfo = team.members.find(m => m.user?._id === currentUser?._id);
  const isLeader = team.leader?._id === currentUser?._id;
  const isCoLeader = currentMemberInfo?.role === 'Co-Leader';

  return (
    <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start', animation: 'fadeInUp 0.35s ease' }}>
      
      {/* ── LEFT: Main Content ───────────────────────── */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '20px' }}>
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
        
        {/* Team Info Header */}
        <div className="glass-panel" style={{ padding: '28px 30px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
              {/* Logo section */}
              <div style={{ position: 'relative', width: '80px', height: '80px', borderRadius: '12px', overflow: 'hidden', border: '2px solid var(--accent-cyan)', background: 'rgba(255,255,255,0.05)', flexShrink: 0 }}>
                <img 
                  src={team.logo || `https://api.dicebear.com/7.x/identicon/svg?seed=${team._id}`} 
                  alt="Team Logo" 
                  style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: uploadingLogo ? 0.5 : 1 }} 
                />
                {uploadingLogo && (
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span className="spinner" style={{ width: '20px', height: '20px', border: '2px solid rgba(0, 245, 212, 0.3)', borderTopColor: 'var(--accent-cyan)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                  </div>
                )}
                {isLeader && (
                  <input 
                    type="file" 
                    accept="image/png, image/jpeg, image/webp" 
                    onChange={handleLogoUpload}
                    disabled={uploadingLogo}
                    style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                    title="Upload new team logo"
                  />
                )}
              </div>
              
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                  <h2 className="neon-text-purple" style={{ margin: 0, fontSize: '22px' }}>{team.name}</h2>
                  <span className="badge badge-purple">{team.game}</span>
                </div>
              <p style={{ color: 'var(--text-muted)', margin: '0 0 12px', fontSize: '14px', lineHeight: '1.6' }}>
                {team.description || 'No description provided.'}
              </p>
              <div style={{ display: 'flex', gap: '20px', fontSize: '13px' }}>
                <span style={{ color: 'var(--text-muted)' }}>
                  Capacity: <strong style={{ color: 'var(--accent-cyan)' }}>{team.members.length} / {team.maxMembers}</strong>
                </span>
              </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              {(isLeader || isCoLeader) && (
                <button className="btn-primary" onClick={loadFriendsToInvite} style={{ padding: '9px 18px', fontSize: '12px' }}>+ INVITE</button>
              )}
              {isLeader && (
                <button className="btn-secondary" onClick={() => setTransferModalOpen(true)} style={{ padding: '9px 18px', fontSize: '12px' }}>TRANSFER LEAD</button>
              )}
              {isLeader && (
                <button className="btn-danger" onClick={() => triggerConfirm('Delete Team', deleteTeam)} style={{ padding: '9px 18px', fontSize: '12px' }}>DELETE</button>
              )}
              {!isLeader && (
                <button className="btn-danger" onClick={() => triggerConfirm('Leave Team', leaveTeam)} style={{ padding: '9px 18px', fontSize: '12px' }}>LEAVE TEAM</button>
              )}
            </div>
          </div>
        </div>

        {/* Member Table */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 className="neon-text-cyan" style={{ margin: '0 0 18px', fontSize: '14px', letterSpacing: '1px' }}>
            SQUAD MEMBERS
            <span style={{ marginLeft: '8px', background: 'rgba(0,245,212,0.12)', color: 'var(--accent-cyan)', border: '1px solid rgba(0,245,212,0.25)', padding: '1px 8px', borderRadius: '20px', fontSize: '11px' }}>
              {team.members.length}
            </span>
          </h3>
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
                {team.members.map((member) => {
                  const memberIsLeader = member.role === 'Leader';
                  const memberIsCoLeader = member.role === 'Co-Leader';
                  return (
                    <tr key={member.user?._id} className="table-row-hover" style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                      <td style={{ padding: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <img
                            src={member.user?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${member.user?.username}`}
                            alt=""
                            className="avatar"
                            style={{ width: 36, height: 36 }}
                          />
                          <span style={{ fontWeight: '600', fontSize: '14px' }}>{member.user?.username}</span>
                        </div>
                      </td>
                      <td style={{ padding: '12px' }}>
                        <span className={
                          memberIsLeader ? 'badge badge-cyan' :
                          memberIsCoLeader ? 'badge badge-purple' :
                          'badge badge-muted'
                        }>
                          {memberIsLeader ? '👑 ' : memberIsCoLeader ? '⭐ ' : ''}{member.role}
                        </span>
                      </td>
                      <td style={{ padding: '12px', fontSize: '13px', color: 'var(--text-muted)' }}>{member.user?.discordUsername || 'N/A'}</td>
                      <td style={{ padding: '12px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <button
                            className="btn-ghost"
                            onClick={() => navigate(`/friend-profile/${member.user?._id}`)}
                            style={{ padding: '5px 10px', fontSize: '11px' }}
                          >
                            View Profile
                          </button>

                          {isLeader && !memberIsLeader && (
                            <>
                              {!memberIsCoLeader ? (
                                <button className="btn-cyan" onClick={() => promoteMember(member.user?._id)} style={{ padding: '5px 10px', fontSize: '11px' }}>Promote</button>
                              ) : (
                                <button className="btn-secondary" onClick={() => demoteMember(member.user?._id)} style={{ padding: '5px 10px', fontSize: '11px' }}>Demote</button>
                              )}
                              <button className="btn-danger" onClick={() => triggerConfirm(`Remove ${member.user?.username}`, () => removeMember(member.user?._id))} style={{ padding: '5px 10px', fontSize: '11px' }}>Remove</button>
                            </>
                          )}
                          {isCoLeader && !memberIsLeader && !memberIsCoLeader && (
                            <button className="btn-danger" onClick={() => triggerConfirm(`Remove ${member.user?.username}`, () => removeMember(member.user?._id))} style={{ padding: '5px 10px', fontSize: '11px' }}>Remove</button>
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

        {/* Invite Friends Modal */}
        {invitesModalOpen && (
          <div className="modal-overlay">
            <div className="glass-panel modal-content" style={{ width: '100%', maxWidth: '500px', padding: '30px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', alignItems: 'center' }}>
                <h3 className="neon-text-purple" style={{ margin: 0 }}>INVITE FRIENDS</h3>
                <button onClick={() => setInvitesModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '22px', cursor: 'pointer', lineHeight: 1 }}>✕</button>
              </div>

              {invitesLoading ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {[1,2,3].map(i => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px' }}>
                      <div className="skeleton skeleton-text" style={{ width: 120 }} />
                      <div className="skeleton skeleton-text" style={{ width: 60 }} />
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '320px', overflowY: 'auto' }}>
                  {friends.length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-state-icon">👥</div>
                      <p className="empty-state-title">No friends to invite</p>
                      <p className="empty-state-subtitle">Add friends first to invite them to your squad.</p>
                    </div>
                  ) : (
                    friends.map((friend) => (
                      <div key={friend._id} className="request-card">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <img
                            src={friend.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${friend.username}`}
                            alt=""
                            className="avatar"
                            style={{ width: 34, height: 34 }}
                          />
                          <span style={{ fontWeight: '600' }}>{friend.username}</span>
                        </div>
                        <button className="btn-cyan" onClick={() => invitePlayer(friend._id)} style={{ padding: '6px 14px', fontSize: '11px' }}>Invite</button>
                      </div>
                    ))
                  )}
                </div>
              )}

              <button className="btn-secondary" onClick={() => setInvitesModalOpen(false)} style={{ width: '100%', marginTop: '20px' }}>CLOSE</button>
            </div>
          </div>
        )}

        {/* Transfer Leadership Modal */}
        {transferModalOpen && (
          <div className="modal-overlay">
            <div className="glass-panel modal-content" style={{ width: '100%', maxWidth: '500px', padding: '30px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', alignItems: 'center' }}>
                <h3 className="neon-text-purple" style={{ margin: 0 }}>TRANSFER LEADERSHIP</h3>
                <button onClick={() => setTransferModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '22px', cursor: 'pointer', lineHeight: 1 }}>✕</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '320px', overflowY: 'auto' }}>
                {team.members.filter(m => m.user?._id !== currentUser?._id).length === 0 ? (
                  <div className="empty-state">
                    <p className="empty-state-title">No other members</p>
                    <p className="empty-state-subtitle">You need at least one other member to transfer leadership.</p>
                  </div>
                ) : (
                  team.members.filter(m => m.user?._id !== currentUser?._id).map((member) => (
                    <div key={member.user?._id} className="request-card">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <img
                          src={member.user?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${member.user?.username}`}
                          alt=""
                          className="avatar"
                          style={{ width: 34, height: 34 }}
                        />
                        <div>
                          <div style={{ fontWeight: '600' }}>{member.user?.username}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{member.role}</div>
                        </div>
                      </div>
                      <button
                        className="btn-cyan"
                        onClick={() => triggerConfirm(`Transfer Leadership to ${member.user?.username}`, () => transferLeadership(member.user?._id))}
                        style={{ padding: '6px 14px', fontSize: '11px' }}
                      >
                        Transfer
                      </button>
                    </div>
                  ))
                )}
              </div>

              <button className="btn-secondary" onClick={() => setTransferModalOpen(false)} style={{ width: '100%', marginTop: '20px' }}>CLOSE</button>
            </div>
          </div>
        )}
      </div>

      {/* ── RIGHT: Chat Sidebar ──────────────────────── */}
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
        <TeamChatSidebar chatType="casualTeam" teamId={teamId} gameProfileId={gameProfileId} title={team.name} />
      </div>

    </div>
  );
};

export default CasualTeamDetails;
