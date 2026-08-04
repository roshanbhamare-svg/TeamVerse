import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useChat } from '../context/ChatContext';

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

const Friends = () => {
  const { gameProfileId } = useParams();
  const navigate = useNavigate();
  const { openChatWithFriend } = useChat();

  // Search Filters
  const [usernameFilter, setUsernameFilter] = useState('');
  const [gameUIDFilter, setGameUIDFilter] = useState('');
  const [rankFilter, setRankFilter] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const [preferredRoleFilter, setPreferredRoleFilter] = useState('');
  const [playStyleFilter, setPlayStyleFilter] = useState('');
  const [languageFilter, setLanguageFilter] = useState('');
  const [playTimeFilter, setPlayTimeFilter] = useState('');
  
  // Lists
  const [searchResults, setSearchResults] = useState([]);
  const [friendsList, setFriendsList] = useState([]);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [casualInvitations, setCasualInvitations] = useState([]);
  
  // Loading & error
  const [searchLoading, setSearchLoading] = useState(false);
  const [listLoading, setListLoading] = useState(false);
  const [searchMessage, setSearchMessage] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [toastType, setToastType] = useState('success');

  // Confirmation dialog state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null); // { type, id, name }

  const showToast = (msg, type = 'success') => {
    setToastMsg(msg);
    setToastType(type);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const fetchFriendsAndRequests = async () => {
    setListLoading(true);
    try {
      // 1. Friends list
      const friendsRes = await api.get(`/game/${gameProfileId}/friend`);
      if (friendsRes.data && friendsRes.data.data) {
        setFriendsList(friendsRes.data.data);
      }

      // 2. Incoming play requests
      const recRes = await api.get(`/game/${gameProfileId}/player-request/received`);
      if (recRes.data && recRes.data.data) {
        setIncomingRequests(recRes.data.data);
      }

      // 3. Sent play requests
      const sentRes = await api.get(`/game/${gameProfileId}/player-request/sent`);
      if (sentRes.data && sentRes.data.data) {
        setSentRequests(sentRes.data.data);
      }

      // 4. Casual team invitations
      const invitesRes = await api.get(`/game/${gameProfileId}/casual-team/invitations/pending`);
      if (invitesRes.data && invitesRes.data.data) {
        setCasualInvitations(invitesRes.data.data);
      }
    } catch (e) {
      console.error("Failed to load friends/requests", e);
    } finally {
      setListLoading(false);
    }
  };

  useEffect(() => {
    fetchFriendsAndRequests();
  }, [gameProfileId]);

  const handleSearch = async (e) => {
    e.preventDefault();
    setSearchLoading(true);
    setSearchMessage('');
    setSearchResults([]);

    const params = {};
    if (usernameFilter) params.username = usernameFilter;
    if (gameUIDFilter) params.gameUID = gameUIDFilter;
    if (rankFilter) params.rank = rankFilter;
    if (regionFilter) params.region = regionFilter;
    if (preferredRoleFilter) params.preferredRole = preferredRoleFilter;
    if (playStyleFilter) params.playStyle = playStyleFilter;
    if (languageFilter) params.language = languageFilter;
    if (playTimeFilter) params.playTime = playTimeFilter;

    try {
      const response = await api.get(`/game/${gameProfileId}/discovery/search`, { params });
      if (response.data && response.data.data) {
        setSearchResults(response.data.data.profiles || []);
        if ((response.data.data.profiles || []).length === 0) {
          setSearchMessage('No players found matching current filters.');
        }
      }
    } catch (err) {
      console.error(err);
      setSearchMessage('Error searching players.');
    } finally {
      setSearchLoading(false);
    }
  };

  const sendPlayRequest = async (receiverId, targetGameProfileId) => {
    try {
      await api.post(`/game/${gameProfileId}/player-request/send`, {
        receiverId,
        gameProfileId: targetGameProfileId,
        message: "Hey, let's squad up!"
      });
      showToast('Play request sent!');
      fetchFriendsAndRequests();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send play request', 'error');
    }
  };

  const handleAcceptRequest = async (requestId) => {
    try {
      await api.put(`/game/${gameProfileId}/player-request/${requestId}/accept`);
      showToast('Play request accepted!');
      setIncomingRequests(prev => prev.filter(r => r._id !== requestId));
      // Re-fetch friends list to show the new friend immediately
      const friendsRes = await api.get(`/game/${gameProfileId}/friend`);
      if (friendsRes.data && friendsRes.data.data) {
        setFriendsList(friendsRes.data.data);
      }
    } catch (err) {
      showToast('Error accepting request', 'error');
    }
  };

  const handleRejectRequest = async (requestId) => {
    try {
      await api.put(`/game/${gameProfileId}/player-request/${requestId}/reject`);
      showToast('Play request rejected');
      setIncomingRequests(prev => prev.filter(r => r._id !== requestId));
    } catch (err) {
      showToast('Error rejecting request', 'error');
    }
  };

  const handleCancelRequest = async (requestId) => {
    try {
      await api.put(`/game/${gameProfileId}/player-request/${requestId}/cancel`);
      showToast('Play request cancelled');
      setSentRequests(prev => prev.filter(r => r._id !== requestId));
    } catch (err) {
      showToast('Error cancelling request', 'error');
    }
  };

  const removeFriend = async (friendId) => {
    try {
      await api.delete(`/game/${gameProfileId}/friend/${friendId}`);
      showToast('Friend removed successfully');
      setFriendsList(prev => prev.filter(f => f._id !== friendId));
    } catch (err) {
      showToast('Error removing friend', 'error');
    }
  };

  // Casual Team Invitation Actions
  const handleAcceptCasualInvite = async (requestId) => {
    try {
      await api.put(`/game/${gameProfileId}/casual-team/requests/${requestId}/accept`);
      showToast('Invitation accepted!');
      setCasualInvitations(prev => prev.filter(i => i._id !== requestId));
    } catch (err) {
      showToast(err.response?.data?.message || 'Error accepting invitation', 'error');
    }
  };

  const handleRejectCasualInvite = async (requestId) => {
    try {
      await api.put(`/game/${gameProfileId}/casual-team/requests/${requestId}/reject`);
      showToast('Invitation rejected');
      setCasualInvitations(prev => prev.filter(i => i._id !== requestId));
    } catch (err) {
      showToast('Error rejecting invitation', 'error');
    }
  };

  const triggerRemoveFriendConfirm = (friend) => {
    setConfirmTarget({ type: 'removeFriend', id: friend._id, name: friend.username });
    setConfirmOpen(true);
  };

  const handleConfirm = () => {
    if (!confirmTarget) return;
    if (confirmTarget.type === 'removeFriend') {
      removeFriend(confirmTarget.id);
    }
    setConfirmOpen(false);
    setConfirmTarget(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      <Toast message={toastMsg} type={toastType} />
      <ConfirmModal
        open={confirmOpen}
        title="Remove Friend"
        message={`Are you sure you want to remove ${confirmTarget?.name} from your friends list?`}
        onConfirm={handleConfirm}
        onCancel={() => { setConfirmOpen(false); setConfirmTarget(null); }}
      />
      
      {/* 1. Play Requests Manager */}
      {(incomingRequests.length > 0 || sentRequests.length > 0 || casualInvitations.length > 0) && (
        <div className="glass-panel" style={{ padding: '20px' }}>
          <h3 className="neon-text-purple" style={{ margin: '0 0 16px' }}>
            NOTIFICATIONS & INVITES ({incomingRequests.length + sentRequests.length + casualInvitations.length})
          </h3>
          
          {casualInvitations.length > 0 && (
            <div style={{ marginBottom: '16px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '16px' }}>
              <h4 style={{ margin: '0 0 8px', color: 'var(--accent-purple-glow)' }}>Casual Squad Invitations</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {casualInvitations.map((invite) => (
                  <div key={invite._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '10px 16px', borderRadius: '6px' }}>
                    <span>
                      <strong>{invite.sender?.username}</strong> invited you to join the squad <strong>{invite.team?.name}</strong> ({invite.team?.game})
                    </span>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn-cyan" onClick={() => handleAcceptCasualInvite(invite._id)} style={{ padding: '6px 12px', fontSize: '12px' }}>Accept</button>
                      <button className="btn-secondary" onClick={() => handleRejectCasualInvite(invite._id)} style={{ padding: '6px 12px', fontSize: '12px' }}>Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {incomingRequests.length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <h4 style={{ margin: '0 0 8px', color: 'var(--accent-cyan)' }}>Incoming Friend Requests</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {incomingRequests.map((req) => (
                  <div key={req._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '10px 16px', borderRadius: '6px' }}>
                    <span><strong>{req.sender?.username}</strong> wants to play {req.gameProfile?.gameName}</span>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn-cyan" onClick={() => handleAcceptRequest(req._id)} style={{ padding: '6px 12px', fontSize: '12px' }}>Accept</button>
                      <button className="btn-secondary" onClick={() => handleRejectRequest(req._id)} style={{ padding: '6px 12px', fontSize: '12px' }}>Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {sentRequests.length > 0 && (
            <div>
              <h4 style={{ margin: '0 0 8px', color: 'var(--text-muted)' }}>Sent Friend Requests</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {sentRequests.map((req) => (
                  <div key={req._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '10px 16px', borderRadius: '6px' }}>
                    <span>Play Request to <strong>{req.receiver?.username}</strong> ({req.status})</span>
                    {req.status === 'Pending' && (
                      <button className="btn-danger" onClick={() => handleCancelRequest(req._id)} style={{ padding: '6px 12px', fontSize: '12px' }}>Cancel</button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. Search Section */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 className="neon-text-cyan" style={{ margin: '0 0 16px' }}>DISCOVER PLAYERS</h3>
        <form onSubmit={handleSearch} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px', marginBottom: '20px' }}>
          <input type="text" className="glass-input" placeholder="Search Username..." value={usernameFilter} onChange={(e) => setUsernameFilter(e.target.value)} />
          <input type="text" className="glass-input" placeholder="Game UID..." value={gameUIDFilter} onChange={(e) => setGameUIDFilter(e.target.value)} />
          <input type="text" className="glass-input" placeholder="Rank..." value={rankFilter} onChange={(e) => setRankFilter(e.target.value)} />
          <input type="text" className="glass-input" placeholder="Region..." value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} />
          <input type="text" className="glass-input" placeholder="Role..." value={preferredRoleFilter} onChange={(e) => setPreferredRoleFilter(e.target.value)} />
          <input type="text" className="glass-input" placeholder="Style..." value={playStyleFilter} onChange={(e) => setPlayStyleFilter(e.target.value)} />
          <input type="text" className="glass-input" placeholder="Language..." value={languageFilter} onChange={(e) => setLanguageFilter(e.target.value)} />
          <input type="text" className="glass-input" placeholder="Play Time..." value={playTimeFilter} onChange={(e) => setPlayTimeFilter(e.target.value)} />
          
          <button type="submit" className="btn-cyan" style={{ gridColumn: '1 / -1' }} disabled={searchLoading}>
            {searchLoading ? 'Searching...' : 'SEARCH PLAYERS'}
          </button>
        </form>

        {searchMessage && <p style={{ color: 'var(--text-muted)' }}>{searchMessage}</p>}

        {searchResults.length > 0 && (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '10px' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-glass)' }}>
                  <th style={{ padding: '12px' }}>User</th>
                  <th style={{ padding: '12px' }}>UID</th>
                  <th style={{ padding: '12px' }}>Rank</th>
                  <th style={{ padding: '12px' }}>Level</th>
                  <th style={{ padding: '12px' }}>Region</th>
                  <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {searchResults.map((prof) => (
                  <tr key={prof._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                    <td style={{ padding: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <img src={prof.user?.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'} alt="" style={{ width: '32px', height: '32px', borderRadius: '50%' }} />
                      <span>{prof.user?.username}</span>
                    </td>
                    <td style={{ padding: '12px' }}>{prof.gameUID}</td>
                    <td style={{ padding: '12px', color: 'var(--accent-cyan)' }}>{prof.rank}</td>
                    <td style={{ padding: '12px' }}>{prof.level}</td>
                    <td style={{ padding: '12px' }}>{prof.region}</td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      <button className="btn-primary" onClick={() => sendPlayRequest(prof.user?._id, prof._id)} style={{ padding: '6px 12px', fontSize: '12px' }}>
                        Send Request
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 3. Friends List */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 className="neon-text-purple" style={{ margin: '0 0 16px' }}>FRIENDS LIST</h3>
        {listLoading && <p style={{ color: 'var(--text-muted)' }}>Loading friends...</p>}
        {!listLoading && friendsList.length === 0 && (
          <p style={{ color: 'var(--text-muted)' }}>No friends playing this game yet. Search other players above!</p>
        )}

        {friendsList.length > 0 && (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-glass)' }}>
                  <th style={{ padding: '12px' }}>Profile Picture</th>
                  <th style={{ padding: '12px' }}>Username</th>
                  <th style={{ padding: '12px' }}>Rank</th>
                  <th style={{ padding: '12px' }}>Level</th>
                  <th style={{ padding: '12px' }}>Region</th>
                  <th style={{ padding: '12px' }}>Status</th>
                  <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {friendsList.map((friendObj) => {
                  const gameProf = friendObj.games?.[0] || {};
                  return (
                    <tr key={friendObj._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                      <td style={{ padding: '12px' }}>
                        <img 
                          src={friendObj.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=avatar'} 
                          alt="" 
                          style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)' }} 
                        />
                      </td>
                      <td style={{ padding: '12px', fontWeight: '600' }}>{friendObj.username}</td>
                      <td style={{ padding: '12px', color: 'var(--accent-cyan)' }}>{gameProf.rank || 'N/A'}</td>
                      <td style={{ padding: '12px' }}>{gameProf.level || 'N/A'}</td>
                      <td style={{ padding: '12px' }}>{gameProf.region || 'N/A'}</td>
                      <td style={{ padding: '12px' }}>
                        <span style={{ 
                           fontSize: '11px', 
                           background: friendObj.isOnline ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255,255,255,0.05)', 
                           color: friendObj.isOnline ? '#34d399' : 'var(--text-muted)',
                           padding: '2px 8px',
                           borderRadius: '10px'
                        }}>
                          {friendObj.isOnline ? 'Online' : 'Offline'}
                        </span>
                      </td>
                      <td style={{ padding: '12px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '8px' }}>
                          <button className="btn-secondary" onClick={() => navigate(`/friend-profile/${friendObj._id}`)} style={{ padding: '6px 12px', fontSize: '12px' }}>
                            View Profile
                          </button>
                          <button className="btn-cyan" onClick={() => openChatWithFriend(friendObj._id, friendObj)} style={{ padding: '6px 12px', fontSize: '12px' }}>
                            Chat
                          </button>
                          <button className="btn-danger" onClick={() => triggerRemoveFriendConfirm(friendObj)} style={{ padding: '6px 12px', fontSize: '12px' }}>
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
};

export default Friends;
