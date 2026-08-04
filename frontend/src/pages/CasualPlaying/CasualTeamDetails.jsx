import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';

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

const CasualTeamDetails = () => {
  const { gameProfileId, teamId } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const { openChatWithTeam } = useChat();

  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [friends, setFriends] = useState([]);
  const [invitesModalOpen, setInvitesModalOpen] = useState(false);
  const [invitesLoading, setInvitesLoading] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [error, setError] = useState('');

  // Toast / Dialog states
  const [toastMsg, setToastMsg] = useState('');
  const [toastType, setToastType] = useState('success');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null); // { type, label, handler }

  const showToast = (msg, type = 'success') => {
    setToastMsg(msg);
    setToastType(type);
    setTimeout(() => setToastMsg(''), 3000);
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

  if (loading) return <p style={{ color: 'var(--text-muted)' }}>Loading squad details...</p>;
  if (error) return <div className="glass-panel" style={{ padding: '20px', color: '#fca5a5' }}>{error}</div>;
  if (!team) return null;

  const currentMemberInfo = team.members.find(m => m.user?._id === currentUser?._id);
  const isLeader = team.leader?._id === currentUser?._id;
  const isCoLeader = currentMemberInfo?.role === 'Co-Leader';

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
      
      {/* Team Info Header */}
      <div className="glass-panel" style={{ padding: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 className="neon-text-purple" style={{ margin: 0 }}>{team.name}</h2>
          <p style={{ color: 'var(--text-muted)', margin: '6px 0 0' }}>{team.description || 'No description provided.'}</p>
          <div style={{ display: 'flex', gap: '16px', fontSize: '13px', marginTop: '12px' }}>
            <span>Capacity: <strong>{team.members.length} / {team.maxMembers}</strong></span>
            <span>Game: <strong>{team.game}</strong></span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button className="btn-cyan" onClick={() => openChatWithTeam(teamId, 'casualTeam')}>
            💬 CHAT
          </button>
          {(isLeader || isCoLeader) && (
            <button className="btn-cyan" onClick={loadFriendsToInvite}>+ INVITE PLAYERS</button>
          )}
          {isLeader && (
            <button className="btn-cyan" onClick={() => setTransferModalOpen(true)}>TRANSFER LEADERSHIP</button>
          )}
          {isLeader && (
            <button className="btn-danger" onClick={() => triggerConfirm('Delete Team', deleteTeam)}>DELETE TEAM</button>
          )}
          {!isLeader && (
            <button className="btn-danger" onClick={() => triggerConfirm('Leave Team', leaveTeam)}>LEAVE TEAM</button>
          )}
        </div>
      </div>

      {/* Member Lists & Role Enforcements */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 className="neon-text-cyan" style={{ margin: '0 0 16px' }}>TEAM MEMBERS</h3>
        <div style={{ overflowX: 'auto' }}>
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
              {team.members.map((member) => {
                const memberIsLeader = member.role === 'Leader';
                const memberIsCoLeader = member.role === 'Co-Leader';
                return (
                  <tr key={member.user?._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                    <td style={{ padding: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <img src={member.user?.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=avatar'} alt="" style={{ width: '32px', height: '32px', borderRadius: '50%' }} />
                      <span>{member.user?.username}</span>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ 
                        fontSize: '11px', 
                        background: memberIsLeader ? 'rgba(0, 245, 212, 0.15)' : memberIsCoLeader ? 'rgba(157, 78, 221, 0.15)' : 'rgba(255,255,255,0.05)', 
                        color: memberIsLeader ? 'var(--accent-cyan)' : memberIsCoLeader ? 'var(--accent-purple-glow)' : 'var(--text-muted)',
                        padding: '2px 8px',
                        borderRadius: '10px'
                      }}>
                        {member.role}
                      </span>
                    </td>
                    <td style={{ padding: '12px' }}>{member.user?.discordUsername || 'N/A'}</td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      {isLeader && !memberIsLeader && (
                        <div style={{ display: 'inline-flex', gap: '8px' }}>
                          {!memberIsCoLeader ? (
                            <button className="btn-cyan" onClick={() => promoteMember(member.user?._id)} style={{ padding: '4px 8px', fontSize: '11px' }}>Promote</button>
                          ) : (
                            <button className="btn-secondary" onClick={() => demoteMember(member.user?._id)} style={{ padding: '4px 8px', fontSize: '11px' }}>Demote</button>
                          )}
                          <button className="btn-danger" onClick={() => triggerConfirm(`Remove ${member.user?.username}`, () => removeMember(member.user?._id))} style={{ padding: '4px 8px', fontSize: '11px' }}>Remove</button>
                        </div>
                      )}
                      {isCoLeader && !memberIsLeader && !memberIsCoLeader && (
                        <button className="btn-danger" onClick={() => triggerConfirm(`Remove ${member.user?.username}`, () => removeMember(member.user?._id))} style={{ padding: '4px 8px', fontSize: '11px' }}>Remove</button>
                      )}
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
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.8)', zIndex: 999,
          display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px'
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px', padding: '30px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 className="neon-text-purple" style={{ margin: 0 }}>INVITE FRIENDS</h3>
              <button onClick={() => setInvitesModalOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', fontSize: '24px', cursor: 'pointer' }}>&times;</button>
            </div>

            {invitesLoading ? <p style={{ color: 'var(--text-muted)' }}>Loading friends...</p> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '300px', overflowY: 'auto' }}>
                {friends.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)' }}>No friends available to invite.</p>
                ) : (
                  friends.map((friend) => (
                    <div key={friend._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px', borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                      <span style={{ fontWeight: '600' }}>{friend.username}</span>
                      <button className="btn-cyan" onClick={() => invitePlayer(friend._id)} style={{ padding: '4px 10px', fontSize: '11px' }}>Invite</button>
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
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.8)', zIndex: 999,
          display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px'
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px', padding: '30px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 className="neon-text-purple" style={{ margin: 0 }}>TRANSFER LEADERSHIP</h3>
              <button onClick={() => setTransferModalOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', fontSize: '24px', cursor: 'pointer' }}>&times;</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '300px', overflowY: 'auto' }}>
              {team.members.filter(m => m.user?._id !== currentUser?._id).length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>No other members available to transfer leadership to.</p>
              ) : (
                team.members.filter(m => m.user?._id !== currentUser?._id).map((member) => (
                  <div key={member.user?._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px', borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                    <span style={{ fontWeight: '600' }}>{member.user?.username} ({member.role})</span>
                    <button className="btn-cyan" onClick={() => triggerConfirm(`Transfer Leadership to ${member.user?.username}`, () => transferLeadership(member.user?._id))} style={{ padding: '4px 10px', fontSize: '11px' }}>Transfer</button>
                  </div>
                ))
              )}
            </div>

            <button className="btn-secondary" onClick={() => setTransferModalOpen(false)} style={{ width: '100%', marginTop: '20px' }}>CLOSE</button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
};

export default CasualTeamDetails;
