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

const TournamentTeamDetails = () => {
  const { gameProfileId, teamId } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const { socket, openChatWithTeam } = useChat();

  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState([]);
  const [friends, setFriends] = useState([]);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Extended features states
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [uidInviteModalOpen, setUidInviteModalOpen] = useState(false);

  // Form states for updating team
  const [desc, setDesc] = useState('');
  const [region, setRegion] = useState('');
  const [maxMembers, setMaxMembers] = useState(5);
  const [minRank, setMinRank] = useState('');
  const [reqRolesStr, setReqRolesStr] = useState('');
  const [recruitmentStatus, setRecruitmentStatus] = useState('Open');
  const [updateLoading, setUpdateLoading] = useState(false);

  // Invite by Game UID states
  const [inviteGameUID, setInviteGameUID] = useState('');
  const [searchedUser, setSearchedUser] = useState(null);
  const [selectedInviteRole, setSelectedInviteRole] = useState('');
  const [uidSearchLoading, setUidSearchLoading] = useState(false);
  const [uidInviteLoading, setUidInviteLoading] = useState(false);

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
      const response = await api.get(`/game/${gameProfileId}/team/${teamId}`);
      if (response.data && response.data.data) {
        const fetchedTeam = response.data.data;
        setTeam(fetchedTeam);
        // Pre-fill update form fields
        setDesc(fetchedTeam.description || '');
        setRegion(fetchedTeam.region || '');
        setMaxMembers(fetchedTeam.maxMembers || 5);
        setMinRank(fetchedTeam.minimumRank || '');
        setReqRolesStr(fetchedTeam.requiredRoles ? fetchedTeam.requiredRoles.join(', ') : '');
        setRecruitmentStatus(fetchedTeam.recruitmentStatus || 'Open');

        // Load team requests if Leader or Co-Leader
        const currentRoleObj = fetchedTeam.members.find(m => m.user?._id === currentUser?._id);
        if (currentRoleObj && ['Leader', 'Co-Leader'].includes(currentRoleObj.role)) {
          const requestsRes = await api.get(`/game/${gameProfileId}/team/${teamId}/requests`);
          if (requestsRes.data && requestsRes.data.data) {
            setRequests(requestsRes.data.data.filter(r => r.status === 'Pending'));
          }
        }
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
      const response = await api.post(`/upload/team/${teamId}/logo`, formData, {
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
    try {
      const response = await api.get(`/game/${gameProfileId}/friend`);
      if (response.data && response.data.data) {
        setFriends(response.data.data);
      }
      setInviteModalOpen(true);
    } catch (e) {
      showToast('Failed to load friends', 'error');
    }
  };

  const inviteFriend = async (friendId, assignedRole) => {
    try {
      await api.post(`/game/${gameProfileId}/team/${teamId}/invite`, {
        userId: friendId,
        role: assignedRole
      });
      showToast('Invitation sent successfully!');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send invitation', 'error');
    }
  };

  // Search player by Game UID
  const searchPlayerByUID = async () => {
    if (!inviteGameUID.trim()) return;
    setUidSearchLoading(true);
    setSearchedUser(null);
    try {
      const res = await api.get(`/game/${gameProfileId}/discovery/search`, {
        params: { gameUID: inviteGameUID.trim() }
      });
      if (res.data?.data?.profiles && res.data.data.profiles.length > 0) {
        // Grab user details from resolved profile
        const prof = res.data.data.profiles[0];
        setSearchedUser({
          _id: prof.user?._id,
          username: prof.user?.username,
          avatar: prof.user?.avatar,
          gameUID: prof.gameUID
        });
      } else {
        showToast('No player found with that Game UID.', 'error');
      }
    } catch (e) {
      showToast('Search failed.', 'error');
    } finally {
      setUidSearchLoading(false);
    }
  };

  // Send invitation using resolved userId
  const invitePlayerByUID = async () => {
    if (!searchedUser || !selectedInviteRole) return;
    setUidInviteLoading(true);
    try {
      await api.post(`/game/${gameProfileId}/team/${teamId}/invite`, {
        userId: searchedUser._id,
        role: selectedInviteRole
      });
      showToast('Invitation sent successfully!');
      setUidInviteModalOpen(false);
      setInviteGameUID('');
      setSearchedUser(null);
      setSelectedInviteRole('');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send invitation', 'error');
    } finally {
      setUidInviteLoading(false);
    }
  };

  const acceptRequest = async (requestId) => {
    try {
      await api.put(`/game/${gameProfileId}/team/requests/${requestId}/accept`);
      showToast('Request accepted!');
      setRequests(prev => prev.filter(r => r._id !== requestId));
      fetchDetails();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to accept request', 'error');
    }
  };

  const rejectRequest = async (requestId) => {
    try {
      await api.put(`/game/${gameProfileId}/team/requests/${requestId}/reject`);
      showToast('Request rejected');
      setRequests(prev => prev.filter(r => r._id !== requestId));
    } catch (err) {
      showToast('Failed to reject request', 'error');
    }
  };

  const removeMember = async (userId) => {
    try {
      await api.post(`/game/${gameProfileId}/team/${teamId}/remove-member`, { userId });
      showToast('Member removed successfully');
      fetchDetails();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to remove member', 'error');
    }
  };

  const updateMemberRole = async (userId, role) => {
    try {
      await api.post(`/game/${gameProfileId}/team/${teamId}/update-role`, { userId, role });
      showToast(`Member role updated to ${role}`);
      fetchDetails();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update member role', 'error');
    }
  };

  const transferLeadership = async (userId) => {
    try {
      await api.post(`/game/${gameProfileId}/team/${teamId}/transfer-leadership`, { userId });
      showToast('Leadership transferred successfully');
      setTransferModalOpen(false);
      fetchDetails();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to transfer leadership', 'error');
    }
  };

  const updateTeamSettings = async (e) => {
    e.preventDefault();
    setUpdateLoading(true);
    try {
      const rolesArr = reqRolesStr
        .split(',')
        .map(r => r.trim())
        .filter(Boolean);

      await api.put(`/game/${gameProfileId}/team/${teamId}`, {
        description: desc,
        region,
        maxMembers: Number(maxMembers),
        minimumRank: minRank,
        requiredRoles: rolesArr,
        recruitmentStatus
      });
      showToast('Team settings updated successfully!');
      setUpdateModalOpen(false);
      fetchDetails();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update team settings', 'error');
    } finally {
      setUpdateLoading(false);
    }
  };

  const leaveTeam = async () => {
    try {
      await api.post(`/game/${gameProfileId}/team/${teamId}/leave`);
      showToast('Left team successfully');
      navigate(`/game/${gameProfileId}/tournament`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to leave team', 'error');
    }
  };

  const deleteTeam = async () => {
    try {
      await api.delete(`/game/${gameProfileId}/team/${teamId}`);
      showToast('Team deleted successfully');
      navigate(`/game/${gameProfileId}/tournament`);
    } catch (err) {
      showToast('Failed to delete team', 'error');
    }
  };

  const triggerConfirm = (label, handler) => {
    setConfirmAction({ label, handler });
    setConfirmOpen(true);
  };
  if (loading) return <p style={{ color: 'var(--text-muted)' }}>Loading team details...</p>;
  if (error) return <div className="glass-panel" style={{ padding: '20px', color: '#fca5a5' }}>{error}</div>;
  if (!team) return null;

  const members = team.members || [];
  const currentMemberInfo = members.find(m => m.user?._id === currentUser?._id);
  const isLeader = team.leader?.toString() === currentUser?._id?.toString() || currentMemberInfo?.role === 'Leader';
  const isCoLeader = currentMemberInfo?.role === 'Co-Leader';
  const recruitBadge = team.recruitmentStatus === 'Open' ? { cls: 'badge badge-cyan', label: 'RECRUITING' } : { cls: 'badge badge-secondary', label: 'CLOSED' };

  return (
    <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start', animation: 'fadeInUp 0.35s ease' }}>
      
      {/* ── LEFT: Main Content ───────────────────────── */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <Toast message={toastMsg} type={toastType} />
        <ConfirmModal
          open={confirmOpen}
          title="Are you sure?"
          message={`Are you sure you want to perform: ${confirmAction?.label}?`}
          onConfirm={() => { confirmAction?.handler(); setConfirmOpen(false); setConfirmAction(null); }}
          onCancel={() => { setConfirmOpen(false); setConfirmAction(null); }}
        />
        
        {/* Header */}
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
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', flexWrap: 'wrap' }}>
                  <span className="badge badge-purple">{team.tournamentName || 'Tournament'}</span>
                  <span className={recruitBadge.cls}>{recruitBadge.label}</span>
                </div>
              <h2 className="neon-text-purple" style={{ margin: '0 0 6px', fontSize: '22px' }}>{team.name}</h2>
              <p style={{ color: 'var(--text-muted)', margin: '0 0 12px', fontSize: '14px', lineHeight: '1.6' }}>
                {team.description || 'No description provided.'}
              </p>
              <div style={{ display: 'flex', gap: '20px', fontSize: '13px', flexWrap: 'wrap' }}>
                <span style={{ color: 'var(--text-muted)' }}>Members: <strong style={{ color: 'var(--accent-cyan)' }}>{members.length} / {team.maxMembers}</strong></span>
                {team.region && <span style={{ color: 'var(--text-muted)' }}>Region: <strong style={{ color: '#fff' }}>{team.region}</strong></span>}
                {team.minimumRank && <span style={{ color: 'var(--text-muted)' }}>Min Rank: <strong style={{ color: 'var(--accent-cyan)' }}>{team.minimumRank}</strong></span>}
              </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              {(isLeader || isCoLeader) && (
                <>
                  <button className="btn-primary" onClick={loadFriendsToInvite} style={{ padding: '9px 16px', fontSize: '12px' }}>+ INVITE FRIEND</button>
                  <button className="btn-primary" onClick={() => setUidInviteModalOpen(true)} style={{ padding: '9px 16px', fontSize: '12px' }}>+ INVITE BY UID</button>
                </>
              )}
              {isLeader && (
                <>
                  <button className="btn-secondary" onClick={() => setUpdateModalOpen(true)} style={{ padding: '9px 16px', fontSize: '12px' }}>EDIT TEAM</button>
                  <button className="btn-secondary" onClick={() => setTransferModalOpen(true)} style={{ padding: '9px 16px', fontSize: '12px' }}>TRANSFER LEAD</button>
                  <button className="btn-danger" onClick={() => triggerConfirm('Delete Team', deleteTeam)} style={{ padding: '9px 16px', fontSize: '12px' }}>DELETE</button>
                </>
              )}
              {!isLeader && currentMemberInfo && (
                <button className="btn-danger" onClick={() => triggerConfirm('Leave Team', leaveTeam)} style={{ padding: '9px 16px', fontSize: '12px' }}>LEAVE TEAM</button>
              )}
            </div>
          </div>
        </div>

        {/* Pending Applications */}
        {(isLeader || isCoLeader) && requests.length > 0 && (
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 className="neon-text-cyan" style={{ margin: '0 0 16px' }}>PENDING APPLICATIONS</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {requests.map((req) => (
                <div key={req._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-glass)', borderRadius: '8px' }}>
                  <div>
                    <span><strong>{req.user?.username}</strong> applied for role: <strong style={{ color: 'var(--accent-cyan)' }}>{req.role || 'Player'}</strong></span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <button className="btn-ghost" onClick={() => navigate(`/friend-profile/${req.user?._id}`)} style={{ padding: '4px 10px', fontSize: '11px' }}>View Profile</button>
                    <button className="btn-cyan" onClick={() => acceptRequest(req._id)} style={{ padding: '4px 10px', fontSize: '11px' }}>Accept</button>
                    <button className="btn-secondary" onClick={() => rejectRequest(req._id)} style={{ padding: '4px 10px', fontSize: '11px' }}>Reject</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Members table */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 className="neon-text-cyan" style={{ margin: '0 0 16px' }}>TOURNAMENT ROSTER MEMBERS</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-glass)' }}>
                <th style={{ padding: '12px' }}>Player</th>
                <th style={{ padding: '12px' }}>Team Role</th>
                <th style={{ padding: '12px' }}>Assigned In-game Role</th>
                <th style={{ padding: '12px' }}>Discord</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => {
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
                    <td style={{ padding: '12px', color: 'var(--accent-purple-glow)' }}>{member.assignedRole || 'Flex Player'}</td>
                    <td style={{ padding: '12px' }}>{member.user?.discordUsername || 'N/A'}</td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        <button
                          className="btn-ghost"
                          onClick={() => navigate(`/friend-profile/${member.user?._id}`)}
                          style={{ padding: '4px 8px', fontSize: '11px' }}
                        >
                          View Profile
                        </button>
                        {isLeader && !memberIsLeader && (
                          <>
                            {!memberIsCoLeader ? (
                              <button className="btn-cyan" onClick={() => updateMemberRole(member.user?._id, 'Co-Leader')} style={{ padding: '4px 8px', fontSize: '11px' }}>Make Co-Leader</button>
                            ) : (
                              <button className="btn-secondary" onClick={() => updateMemberRole(member.user?._id, 'Member')} style={{ padding: '4px 8px', fontSize: '11px' }}>Demote</button>
                            )}
                            <button className="btn-danger" onClick={() => triggerConfirm(`Remove member ${member.user?.username}`, () => removeMember(member.user?._id))} style={{ padding: '4px 8px', fontSize: '11px' }}>Remove</button>
                          </>
                        )}
                        {isCoLeader && !memberIsLeader && !memberIsCoLeader && (
                          <button className="btn-danger" onClick={() => triggerConfirm(`Remove member ${member.user?.username}`, () => removeMember(member.user?._id))} style={{ padding: '4px 8px', fontSize: '11px' }}>Remove</button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Modals... */}
        {inviteModalOpen && (
          <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.8)', zIndex: 999,
            display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px'
          }}>
            <div className="glass-panel" style={{ width: '100%', maxWidth: '500px', padding: '30px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                <h3 className="neon-text-purple" style={{ margin: 0 }}>INVITE COMPATIBLE FRIENDS</h3>
                <button onClick={() => setInviteModalOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', fontSize: '24px', cursor: 'pointer' }}>&times;</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '300px', overflowY: 'auto' }}>
                {friends.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)' }}>No friends available to invite.</p>
                ) : (
                  friends.map((friend) => (
                    <div key={friend._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px', borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                      <span>{friend.username}</span>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <button
                          className="btn-ghost"
                          onClick={() => navigate(`/friend-profile/${friend._id}`)}
                          style={{ padding: '4px 8px', fontSize: '11px' }}
                        >
                          View Profile
                        </button>
                        <select id={`role-select-${friend._id}`} className="glass-input" style={{ padding: '4px 8px', fontSize: '11px' }}>
                          <option value="">Select Role</option>
                          {(team.requiredRoles || []).map(r => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                        <button 
                          className="btn-cyan" 
                          onClick={() => {
                            const roleVal = document.getElementById(`role-select-${friend._id}`).value;
                            if (!roleVal) {
                              showToast('Please select an in-game role.', 'error');
                              return;
                            }
                            inviteFriend(friend._id, roleVal);
                          }} 
                          style={{ padding: '4px 10px', fontSize: '11px' }}
                        >
                          Invite
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <button className="btn-secondary" onClick={() => setInviteModalOpen(false)} style={{ width: '100%', marginTop: '20px' }}>CLOSE</button>
            </div>
          </div>
        )}

        {uidInviteModalOpen && (
          <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.8)', zIndex: 999,
            display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px'
          }}>
            <div className="glass-panel" style={{ width: '100%', maxWidth: '500px', padding: '30px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <h3 className="neon-text-purple" style={{ margin: 0 }}>INVITE PLAYER BY GAME UID</h3>
                <button onClick={() => setUidInviteModalOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', fontSize: '24px', cursor: 'pointer' }}>&times;</button>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <input 
                  type="text" 
                  className="glass-input" 
                  placeholder="Enter Game UID..." 
                  value={inviteGameUID} 
                  onChange={e => setInviteGameUID(e.target.value)} 
                  style={{ flex: 1 }}
                />
                <button className="btn-cyan" onClick={searchPlayerByUID} disabled={uidSearchLoading}>
                  {uidSearchLoading ? 'Searching...' : 'Search'}
                </button>
              </div>

              {searchedUser && (
                <div style={{
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border-glass)',
                  borderRadius: '8px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <img src={searchedUser.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=avatar'} alt="" style={{ width: '32px', height: '32px', borderRadius: '50%' }} />
                    <div>
                      <div style={{ fontWeight: '600' }}>{searchedUser.username}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>UID: {searchedUser.gameUID}</div>
                    </div>
                    <button
                      className="btn-ghost"
                      onClick={() => navigate(`/friend-profile/${searchedUser._id}`)}
                      style={{ padding: '4px 8px', fontSize: '11px', marginLeft: 'auto' }}
                    >
                      View Profile
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Select in-game role</label>
                    <select 
                      className="glass-input" 
                      value={selectedInviteRole} 
                      onChange={e => setSelectedInviteRole(e.target.value)}
                    >
                      <option value="">— Select Required Role —</option>
                      {(team.requiredRoles || []).map(r => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>
                  <button className="btn-cyan" onClick={invitePlayerByUID} disabled={!selectedInviteRole || uidInviteLoading} style={{ marginTop: '8px' }}>
                    {uidInviteLoading ? 'Inviting...' : 'Send Invitation'}
                  </button>
                </div>
              )}

              <button className="btn-secondary" onClick={() => { setUidInviteModalOpen(false); setInviteGameUID(''); setSearchedUser(null); }}>CLOSE</button>
            </div>
          </div>
        )}

        {updateModalOpen && (
          <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.8)', zIndex: 999,
            display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px'
          }}>
            <div className="glass-panel" style={{ width: '100%', maxWidth: '550px', padding: '30px', maxHeight: '90vh', overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                <h3 className="neon-text-purple" style={{ margin: 0 }}>EDIT TEAM SETTINGS</h3>
                <button onClick={() => setUpdateModalOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', fontSize: '24px', cursor: 'pointer' }}>&times;</button>
              </div>

              <form onSubmit={updateTeamSettings} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Description</label>
                  <textarea className="glass-input" rows="2" value={desc} onChange={e => setDesc(e.target.value)} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label>Region</label>
                    <input type="text" className="glass-input" value={region} onChange={e => setRegion(e.target.value)} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label>Minimum Rank</label>
                    <input type="text" className="glass-input" value={minRank} onChange={e => setMinRank(e.target.value)} />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Required Roles (comma separated)</label>
                  <input type="text" className="glass-input" placeholder="e.g. Duelist, Controller, Initiator" value={reqRolesStr} onChange={e => setReqRolesStr(e.target.value)} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label>Max Members</label>
                    <input type="number" className="glass-input" value={maxMembers} onChange={e => setMaxMembers(Number(e.target.value))} min="2" max="20" required />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label>Recruitment Status</label>
                    <select className="glass-input" value={recruitmentStatus} onChange={e => setRecruitmentStatus(e.target.value)}>
                      <option value="Open">Open</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                  <button type="submit" className="btn-cyan" style={{ flex: 1 }} disabled={updateLoading}>
                    {updateLoading ? 'Saving...' : 'SAVE CHANGES'}
                  </button>
                  <button type="button" className="btn-secondary" onClick={() => setUpdateModalOpen(false)} style={{ flex: 1 }}>CANCEL</button>
                </div>
              </form>
            </div>
          </div>
        )}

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
                {members.filter(m => m.user?._id !== currentUser?._id).length === 0 ? (
                  <p style={{ color: 'var(--text-muted)' }}>No other members available to transfer leadership to.</p>
                ) : (
                  members.filter(m => m.user?._id !== currentUser?._id).map((member) => (
                    <div key={member.user?._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px', borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                      <span style={{ fontWeight: '600' }}>{member.user?.username} ({member.role})</span>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <button
                          className="btn-ghost"
                          onClick={() => navigate(`/friend-profile/${member.user?._id}`)}
                          style={{ padding: '4px 10px', fontSize: '11px' }}
                        >
                          View Profile
                        </button>
                        <button className="btn-cyan" onClick={() => triggerConfirm(`Transfer Leadership to ${member.user?.username}`, () => transferLeadership(member.user?._id))} style={{ padding: '4px 10px', fontSize: '11px' }}>Transfer</button>
                      </div>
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
        <TeamChatSidebar chatType="team" teamId={teamId} gameProfileId={gameProfileId} title={team.name} />
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
};

export default TournamentTeamDetails;
