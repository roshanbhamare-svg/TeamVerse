import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useChat } from '../context/ChatContext';
import {
  pageVariants,
  staggerContainer,
  staggerContainerFast,
  listItemVariants,
  tableRowVariants,
  cardVariants,
  overlayVariants,
  modalVariants,
  toastVariants,
  fadeUpVariants,
} from '../animations';

/* ── Toast ────────────────────────────────────────────────────────────── */
const Toast = ({ message, type = 'success' }) => {
  if (!message) return null;
  const isError = type === 'error';
  return (
    <motion.div
      variants={toastVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      style={{
        position: 'fixed', top: '80px', right: '24px', zIndex: 1100,
        background: isError ? 'rgba(244,63,94,0.10)' : 'rgba(0,200,150,0.10)',
        border: `1px solid ${isError ? 'rgba(244,63,94,0.40)' : 'rgba(0,200,150,0.40)'}`,
        borderRadius: 'var(--radius-lg)', padding: '12px 20px',
        color: isError ? 'var(--accent-rose)' : 'var(--accent-emerald)',
        fontWeight: '700', fontSize: '13px',
        backdropFilter: 'blur(20px)',
        display: 'flex', alignItems: 'center', gap: '10px',
        maxWidth: '340px',
        boxShadow: isError ? 'var(--glow-rose)' : 'var(--glow-emerald)',
      }}>
      <span style={{ fontSize: '16px' }}>{isError ? '✕' : '✓'}</span>
      {message}
    </motion.div>
  );
};

/* ── Confirm Modal ─────────────────────────────────────────────────────── */
const ConfirmModal = ({ open, title, message, onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <motion.div className="modal-overlay" variants={overlayVariants} initial="initial" animate="animate" exit="exit">
      <motion.div className="glass-panel modal-content" variants={modalVariants} initial="initial" animate="animate" exit="exit" style={{ width: '100%', maxWidth: '400px', padding: '28px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: 'var(--text-primary)' }}>{title}</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: 0, lineHeight: 1.65 }}>{message}</p>
        <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
          <button className="btn-danger" onClick={onConfirm} style={{ flex: 1 }}>Remove</button>
          <button className="btn-secondary" onClick={onCancel} style={{ flex: 1 }}>Cancel</button>
        </div>
      </motion.div>
    </motion.div>
  );
};

/* ── Section Header ────────────────────────────────────────────────────── */
const SectionHeader = ({ title, count, color = 'var(--accent-cyan)', badgeClass = 'badge-cyan', icon }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
    {icon && <span style={{ fontSize: '14px' }}>{icon}</span>}
    <h3 style={{ margin: 0, fontSize: '12px', fontWeight: '700', color, letterSpacing: '0.07em', textTransform: 'uppercase' }}>
      {title}
    </h3>
    {count != null && count > 0 && (
      <span className={`badge ${badgeClass}`}>{count}</span>
    )}
    <div style={{ flex: 1, height: '1px', background: 'var(--border-subtle)' }} />
  </div>
);

/* ── Skeleton ──────────────────────────────────────────────────────────── */
const FriendSkeletonRow = () => (
  <tr>
    <td style={{ padding: '12px' }}><div className="skeleton skeleton-avatar" style={{ width: 36, height: 36 }} /></td>
    <td style={{ padding: '12px' }}><div className="skeleton skeleton-text" style={{ width: 90 }} /></td>
    <td style={{ padding: '12px' }}><div className="skeleton skeleton-text" style={{ width: 60, borderRadius: 20 }} /></td>
    <td style={{ padding: '12px' }}><div className="skeleton skeleton-text" style={{ width: 50 }} /></td>
    <td style={{ padding: '12px', textAlign: 'right' }}>
      <div style={{ display: 'inline-flex', gap: 6 }}>
        <div className="skeleton" style={{ width: 80, height: 28, borderRadius: 8 }} />
        <div className="skeleton" style={{ width: 56, height: 28, borderRadius: 8 }} />
        <div className="skeleton" style={{ width: 64, height: 28, borderRadius: 8 }} />
      </div>
    </td>
  </tr>
);

/* ── Main Component ─────────────────────────────────────────────────────── */
const Friends = () => {
  const { gameProfileId } = useParams();
  const navigate = useNavigate();
  const { openChatWithFriend, socket } = useChat();

  const [usernameFilter, setUsernameFilter]           = useState('');
  const [gameUIDFilter, setGameUIDFilter]             = useState('');
  const [rankFilter, setRankFilter]                   = useState('');
  const [regionFilter, setRegionFilter]               = useState('');
  const [preferredRoleFilter, setPreferredRoleFilter] = useState('');
  const [playStyleFilter, setPlayStyleFilter]         = useState('');
  const [languageFilter, setLanguageFilter]           = useState('');
  const [playTimeFilter, setPlayTimeFilter]           = useState('');

  const [searchResults, setSearchResults]         = useState([]);
  const [friendsList, setFriendsList]             = useState([]);
  const [incomingRequests, setIncomingRequests]   = useState([]);
  const [sentRequests, setSentRequests]           = useState([]);
  const [casualInvitations, setCasualInvitations] = useState([]);

  const [searchLoading, setSearchLoading] = useState(false);
  const [listLoading, setListLoading]     = useState(false);
  const [searchMessage, setSearchMessage] = useState('');
  const [toastMsg, setToastMsg]           = useState('');
  const [toastType, setToastType]         = useState('success');

  const [confirmOpen, setConfirmOpen]     = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToastMsg(msg); setToastType(type);
    setTimeout(() => setToastMsg(''), 3500);
  };

  const fetchFriendsAndRequests = async () => {
    setListLoading(true);
    try {
      const [friendsRes, recRes, sentRes, invitesRes] = await Promise.all([
        api.get(`/game/${gameProfileId}/friend`),
        api.get(`/game/${gameProfileId}/player-request/received?status=Pending`),
        api.get(`/game/${gameProfileId}/player-request/sent?status=Pending`),
        api.get(`/game/${gameProfileId}/casual-team/invitations/pending`),
      ]);
      if (friendsRes.data?.data)  setFriendsList(friendsRes.data.data);
      if (recRes.data?.data)      setIncomingRequests(recRes.data.data);
      if (sentRes.data?.data)     setSentRequests(sentRes.data.data);
      if (invitesRes.data?.data)  setCasualInvitations(invitesRes.data.data);
    } catch (e) { console.error('Failed to load friends/requests', e); }
    finally { setListLoading(false); }
  };

  useEffect(() => { fetchFriendsAndRequests(); }, [gameProfileId]);

  useEffect(() => {
    if (!socket) return;

    const handleOnlineFriends = (onlineIds) => {
      setFriendsList(prev => prev.map(f =>
        onlineIds.includes(f._id) ? { ...f, isOnline: true } : f
      ));
    };

    const handlePresenceUpdate = ({ userId, status }) => {
      setFriendsList(prev => prev.map(f =>
        f._id === userId ? { ...f, isOnline: status === 'online' } : f
      ));
    };

    const handleNewRequest = (newReq) => {
      setIncomingRequests(prev => [newReq, ...prev]);
      showToast('New play request received!', 'success');
    };

    const handleCancelledRequest = ({ requestId }) => {
      setIncomingRequests(prev => prev.filter(r => r._id !== requestId));
    };

    const handleAcceptedRequest = () => {
      fetchFriendsAndRequests();
      showToast('Your play request was accepted!', 'success');
    };

    const handleRejectedRequest = ({ requestId }) => {
      setSentRequests(prev => prev.filter(r => r._id !== requestId));
    };

    const handleFriendRemoved = ({ friendId }) => {
      setFriendsList(prev => prev.filter(f => f._id !== friendId));
    };

    socket.on('presence:online_friends', handleOnlineFriends);
    socket.on('presence:update', handlePresenceUpdate);
    socket.on('player_request:new', handleNewRequest);
    socket.on('player_request:cancelled', handleCancelledRequest);
    socket.on('player_request:accepted', handleAcceptedRequest);
    socket.on('player_request:rejected', handleRejectedRequest);
    socket.on('friend:removed', handleFriendRemoved);

    return () => {
      socket.off('presence:online_friends', handleOnlineFriends);
      socket.off('presence:update', handlePresenceUpdate);
      socket.off('player_request:new', handleNewRequest);
      socket.off('player_request:cancelled', handleCancelledRequest);
      socket.off('player_request:accepted', handleAcceptedRequest);
      socket.off('player_request:rejected', handleRejectedRequest);
      socket.off('friend:removed', handleFriendRemoved);
    };
  }, [socket]);

  const handleSearch = async (e) => {
    e.preventDefault();
    setSearchLoading(true); setSearchMessage(''); setSearchResults([]);
    const params = {};
    if (usernameFilter)      params.username      = usernameFilter;
    if (gameUIDFilter)       params.gameUID       = gameUIDFilter;
    if (rankFilter)          params.rank          = rankFilter;
    if (regionFilter)        params.region        = regionFilter;
    if (preferredRoleFilter) params.preferredRole = preferredRoleFilter;
    if (playStyleFilter)     params.playStyle     = playStyleFilter;
    if (languageFilter)      params.language      = languageFilter;
    if (playTimeFilter)      params.playTime      = playTimeFilter;
    try {
      const response = await api.get(`/game/${gameProfileId}/discovery/search`, { params });
      if (response.data?.data) {
        setSearchResults(response.data.data.profiles || []);
        if ((response.data.data.profiles || []).length === 0) setSearchMessage('No players found matching these filters.');
      }
    } catch { setSearchMessage('Error searching players.'); }
    finally { setSearchLoading(false); }
  };

  const sendPlayRequest = async (receiverId, targetGameProfileId) => {
    try {
      await api.post(`/game/${gameProfileId}/player-request/send`, { receiverId, gameProfileId: targetGameProfileId, message: "Hey, let's squad up!" });
      showToast('Play request sent!');
      fetchFriendsAndRequests();
    } catch (err) { showToast(err.response?.data?.message || 'Failed to send play request', 'error'); }
  };

  const handleAcceptRequest = async (requestId) => {
    try {
      await api.put(`/game/${gameProfileId}/player-request/${requestId}/accept`);
      showToast('Friend request accepted');
      setIncomingRequests(prev => prev.filter(r => r._id !== requestId));
      const friendsRes = await api.get(`/game/${gameProfileId}/friend`);
      if (friendsRes.data?.data) setFriendsList(friendsRes.data.data);
    } catch (err) { showToast(err.response?.data?.message || 'Error accepting request', 'error'); }
  };

  const handleRejectRequest = async (requestId) => {
    try {
      await api.put(`/game/${gameProfileId}/player-request/${requestId}/reject`);
      showToast('Friend request rejected');
      setIncomingRequests(prev => prev.filter(r => r._id !== requestId));
    } catch (err) { showToast(err.response?.data?.message || 'Error rejecting request', 'error'); }
  };

  const handleCancelRequest = async (requestId) => {
    try {
      await api.put(`/game/${gameProfileId}/player-request/${requestId}/cancel`);
      showToast('Play request cancelled');
      setSentRequests(prev => prev.filter(r => r._id !== requestId));
    } catch { showToast('Error cancelling request', 'error'); }
  };

  const removeFriend = async (friendId) => {
    try {
      await api.delete(`/game/${gameProfileId}/friend/${friendId}`);
      showToast('Friend removed');
      setFriendsList(prev => prev.filter(f => f._id !== friendId));
    } catch { showToast('Error removing friend', 'error'); }
  };

  const handleAcceptCasualInvite = async (requestId) => {
    try {
      await api.put(`/game/${gameProfileId}/casual-team/requests/${requestId}/accept`);
      showToast('Invitation accepted!');
      setCasualInvitations(prev => prev.filter(i => i._id !== requestId));
    } catch (err) { showToast(err.response?.data?.message || 'Error accepting invitation', 'error'); }
  };

  const handleRejectCasualInvite = async (requestId) => {
    try {
      await api.put(`/game/${gameProfileId}/casual-team/requests/${requestId}/reject`);
      showToast('Invitation rejected');
      setCasualInvitations(prev => prev.filter(i => i._id !== requestId));
    } catch { showToast('Error rejecting invitation', 'error'); }
  };

  const triggerRemoveFriendConfirm = (friend) => {
    setConfirmTarget({ type: 'removeFriend', id: friend._id, name: friend.username });
    setConfirmOpen(true);
  };

  const handleConfirm = () => {
    if (!confirmTarget) return;
    if (confirmTarget.type === 'removeFriend') removeFriend(confirmTarget.id);
    setConfirmOpen(false); setConfirmTarget(null);
  };

  const totalNotifications = incomingRequests.length + sentRequests.length + casualInvitations.length;

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <AnimatePresence>
        {toastMsg && <Toast message={toastMsg} type={toastType} />}
      </AnimatePresence>
      <AnimatePresence>
        <ConfirmModal
          open={confirmOpen}
          title="Remove Friend"
          message={`Are you sure you want to remove ${confirmTarget?.name} from your friends list?`}
          onConfirm={handleConfirm}
          onCancel={() => { setConfirmOpen(false); setConfirmTarget(null); }}
        />
      </AnimatePresence>

      {/* ── Notifications & Invites ───────────────────────────────────── */}
      <motion.div variants={fadeUpVariants} initial="initial" animate="animate" className="glass-panel" style={{ padding: '22px 24px', borderColor: 'rgba(99,102,241,0.18)' }}>
        <SectionHeader
          title="Notifications & Invites"
          count={totalNotifications}
          color="#818cf8"
          badgeClass="badge-indigo"
          icon="🔔"
        />

        {totalNotifications === 0 ? (
          <div className="empty-state" style={{ padding: '20px', minHeight: 'auto' }}>
            <div className="empty-state-icon" style={{ fontSize: '24px' }}>✨</div>
            <p className="empty-state-title" style={{ fontSize: '13px' }}>No new notifications</p>
            <p className="empty-state-subtitle" style={{ fontSize: '11px' }}>You're all caught up!</p>
          </div>
        ) : (
          <>

          {/* Squad Invitations */}
          {casualInvitations.length > 0 && (
            <div style={{ marginBottom: '18px' }}>
              <p style={{ margin: '0 0 10px', fontSize: '11px', fontWeight: '700', letterSpacing: '0.06em', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                ⚡ Squad Invitations
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <AnimatePresence>
                  {casualInvitations.map((invite) => (
                    <motion.div key={invite._id} variants={listItemVariants} initial="initial" animate="animate" exit="exit" className="request-card">
                      <span style={{ fontSize: '13px', lineHeight: 1.5 }}>
                        <strong style={{ color: 'var(--accent-cyan)' }}>{invite.sender?.username}</strong>
                        <span style={{ color: 'var(--text-muted)' }}> invited you to </span>
                        <strong style={{ color: 'var(--text-primary)' }}>{invite.team?.name}</strong>
                        <span style={{ color: 'var(--text-muted)' }}> ({invite.team?.game})</span>
                      </span>
                      <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                        <button className="btn-cyan" onClick={() => handleAcceptCasualInvite(invite._id)} style={{ padding: '5px 12px' }}>Accept</button>
                        <button className="btn-secondary" onClick={() => handleRejectCasualInvite(invite._id)} style={{ padding: '5px 12px' }}>Decline</button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}

          {/* Incoming Play Requests */}
          {incomingRequests.length > 0 && (
            <div style={{ marginBottom: '18px' }}>
              <p style={{ margin: '0 0 10px', fontSize: '11px', fontWeight: '700', letterSpacing: '0.06em', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                🎮 Incoming Play Requests
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <AnimatePresence>
                  {incomingRequests.map((req) => (
                    <motion.div key={req._id} variants={listItemVariants} initial="initial" animate="animate" exit="exit" className="request-card">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <img
                          src={req.sender?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${req.sender?.username}`}
                          alt=""
                          className="avatar"
                          style={{ width: 32, height: 32 }}
                        />
                        <span style={{ fontSize: '13px' }}>
                          <strong style={{ color: 'var(--text-primary)' }}>{req.sender?.username}</strong>
                          <span style={{ color: 'var(--text-muted)' }}> wants to play </span>
                          <strong style={{ color: 'var(--accent-cyan)' }}>{req.gameProfile?.gameName}</strong>
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                        <button className="btn-cyan" onClick={() => handleAcceptRequest(req._id)} style={{ padding: '5px 12px' }}>Accept</button>
                        <button className="btn-secondary" onClick={() => handleRejectRequest(req._id)} style={{ padding: '5px 12px' }}>Decline</button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}

          {/* Sent Requests */}
          {sentRequests.length > 0 && (
            <div>
              <p style={{ margin: '0 0 10px', fontSize: '11px', fontWeight: '700', letterSpacing: '0.06em', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                📤 Sent Requests
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {sentRequests.map((req) => (
                  <div key={req._id} className="request-card">
                    <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                      Play request to{' '}
                      <strong style={{ color: 'var(--text-primary)' }}>{req.receiver?.username}</strong>
                      <span style={{ marginLeft: '8px' }}>
                        <span className="badge badge-muted">{req.status}</span>
                      </span>
                    </span>
                    {req.status === 'Pending' && (
                      <button className="btn-danger" onClick={() => handleCancelRequest(req._id)} style={{ padding: '5px 12px', flexShrink: 0 }}>Cancel</button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          </>
        )}
      </motion.div>

      {/* ── Discover Players ─────────────────────────────────────────────── */}
      <motion.div variants={fadeUpVariants} initial="initial" animate="animate" className="glass-panel" style={{ padding: '22px 24px' }}>
        <SectionHeader title="Discover Players" color="var(--accent-cyan)" badgeClass="badge-cyan" icon="🔍" />

        <form onSubmit={handleSearch} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '10px' }}>
            <input type="text" className="glass-input" placeholder="Username..." value={usernameFilter} onChange={e => setUsernameFilter(e.target.value)} />
            <input type="text" className="glass-input" placeholder="Game UID..." value={gameUIDFilter} onChange={e => setGameUIDFilter(e.target.value)} />
            <input type="text" className="glass-input" placeholder="Rank..." value={rankFilter} onChange={e => setRankFilter(e.target.value)} />
            <input type="text" className="glass-input" placeholder="Region..." value={regionFilter} onChange={e => setRegionFilter(e.target.value)} />
            <input type="text" className="glass-input" placeholder="Role..." value={preferredRoleFilter} onChange={e => setPreferredRoleFilter(e.target.value)} />
            <input type="text" className="glass-input" placeholder="Play Style..." value={playStyleFilter} onChange={e => setPlayStyleFilter(e.target.value)} />
            <input type="text" className="glass-input" placeholder="Language..." value={languageFilter} onChange={e => setLanguageFilter(e.target.value)} />
            <input type="text" className="glass-input" placeholder="Play Time..." value={playTimeFilter} onChange={e => setPlayTimeFilter(e.target.value)} />
          </div>
          <button type="submit" className="btn-cyan" disabled={searchLoading} style={{ alignSelf: 'flex-start', minWidth: '160px' }}>
            {searchLoading ? 'Searching...' : '🔍 Search Players'}
          </button>
        </form>

        {/* Search Results */}
        {searchLoading && (
          <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '1px' }}>
            {[1, 2, 3].map(i => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <div className="skeleton skeleton-avatar" style={{ width: 34, height: 34, flexShrink: 0 }} />
                <div className="skeleton skeleton-text" style={{ width: '18%' }} />
                <div className="skeleton skeleton-text" style={{ width: '10%' }} />
                <div className="skeleton skeleton-text" style={{ width: '8%' }} />
              </div>
            ))}
          </div>
        )}

        {!searchLoading && searchMessage && (
          <div className="empty-state" style={{ padding: '28px 20px' }}>
            <div className="empty-state-icon">🔍</div>
            <p className="empty-state-title">No players found</p>
            <p className="empty-state-subtitle">{searchMessage}</p>
          </div>
        )}

        {!searchLoading && searchResults.length > 0 && (
          <div style={{ overflowX: 'auto', marginTop: '16px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-glass)' }}>
                  {['Player', 'UID', 'Rank', 'Level', 'Region', ''].map(h => (
                    <th key={h} style={{ textAlign: h === '' ? 'right' : 'left' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <motion.tbody variants={staggerContainerFast} initial="initial" animate="animate">
                {searchResults.map((prof) => (
                  <motion.tr
                    key={prof._id}
                    variants={tableRowVariants}
                    className="table-row-hover"
                    style={{ borderBottom: '1px solid var(--border-subtle)' }}
                  >
                    <td style={{ padding: '11px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <img src={prof.user?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${prof.user?.username}`} alt="" className="avatar" style={{ width: 32, height: 32 }} />
                        <span style={{ fontWeight: '600', fontSize: '13px' }}>{prof.user?.username}</span>
                      </div>
                    </td>
                    <td style={{ padding: '11px 12px', fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{prof.gameUID}</td>
                    <td style={{ padding: '11px 12px' }}><span className="badge badge-cyan">{prof.rank || 'Unranked'}</span></td>
                    <td style={{ padding: '11px 12px', fontSize: '12px', color: 'var(--text-secondary)' }}>{prof.level}</td>
                    <td style={{ padding: '11px 12px', fontSize: '12px', color: 'var(--text-secondary)' }}>{prof.region || '—'}</td>
                    <td style={{ padding: '11px 12px', textAlign: 'right' }}>
                      <button className="btn-primary" onClick={() => sendPlayRequest(prof.user?._id, prof._id)} style={{ padding: '6px 14px' }}>
                        + Add Friend
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </motion.tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* ── Friends List ─────────────────────────────────────────────────── */}
      <motion.div variants={fadeUpVariants} initial="initial" animate="animate" className="glass-panel" style={{ padding: '22px 24px' }}>
        <SectionHeader
          title="Friends List"
          count={friendsList.length}
          color="#818cf8"
          badgeClass="badge-indigo"
          icon="👥"
        />

        {listLoading && (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>{[1, 2, 3, 4].map(i => <FriendSkeletonRow key={i} />)}</tbody>
          </table>
        )}

        {!listLoading && friendsList.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon">👾</div>
            <p className="empty-state-title">No friends yet</p>
            <p className="empty-state-subtitle">Search for players and send a play request to get started!</p>
          </div>
        )}

        {!listLoading && friendsList.length > 0 && (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-glass)' }}>
                  {['Avatar', 'Username', 'Rank', 'Status', 'Actions'].map(h => (
                    <th key={h} style={{ textAlign: h === 'Actions' ? 'right' : 'left' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <motion.tbody variants={staggerContainerFast} initial="initial" animate="animate">
                {friendsList.map((friendObj) => {
                  const gameProf = friendObj.games?.[0] || {};
                  return (
                    <motion.tr
                      key={friendObj._id}
                      variants={tableRowVariants}
                      className="table-row-hover"
                      style={{ borderBottom: '1px solid var(--border-subtle)' }}
                    >
                      <td style={{ padding: '11px 12px' }}>
                        <img
                          src={friendObj.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${friendObj.username}`}
                          alt=""
                          className="avatar"
                          style={{ width: 36, height: 36 }}
                        />
                      </td>
                      <td style={{ padding: '11px 12px', fontWeight: '700', fontSize: '13px', color: 'var(--text-primary)' }}>
                        {friendObj.username}
                      </td>
                      <td style={{ padding: '11px 12px' }}>
                        <span className="badge badge-cyan">{gameProf.rank || 'N/A'}</span>
                      </td>
                      <td style={{ padding: '11px 12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <div className={friendObj.isOnline ? 'status-online' : 'status-offline'} />
                          <span style={{
                            fontSize: '12px',
                            color: friendObj.isOnline ? 'var(--accent-emerald)' : 'var(--text-muted)',
                            fontWeight: '600',
                          }}>
                            {friendObj.isOnline ? 'Online' : 'Offline'}
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: '11px 12px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                          <button className="btn-ghost" onClick={() => navigate(`/friend-profile/${friendObj._id}`)} style={{ padding: '5px 11px' }}>
                            View Profile
                          </button>
                          <button className="btn-cyan" onClick={() => openChatWithFriend(friendObj._id, friendObj)} style={{ padding: '5px 11px' }}>
                            💬 Chat
                          </button>
                          <button className="btn-danger" onClick={() => triggerRemoveFriendConfirm(friendObj)} style={{ padding: '5px 11px' }}>
                            Remove
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </motion.tbody>
            </table>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};

export default Friends;
