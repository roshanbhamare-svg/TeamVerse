import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import {
  pageVariants,
  staggerContainer,
  cardVariants,
  cardHover,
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
      exit="exit" style={{
      position: 'fixed', top: '80px', right: '24px', zIndex: 1100,
      background: isError ? 'rgba(244,63,94,0.10)' : 'rgba(0,200,150,0.10)',
      border: `1px solid ${isError ? 'rgba(244,63,94,0.40)' : 'rgba(0,200,150,0.40)'}`,
      borderRadius: 'var(--radius-lg)', padding: '12px 20px',
      color: isError ? 'var(--accent-rose)' : 'var(--accent-emerald)',
      fontWeight: '700', fontSize: '13px',
      backdropFilter: 'blur(20px)',
      display: 'flex', alignItems: 'center', gap: '10px',
      animation: 'toastSlideIn 0.35s cubic-bezier(0.34,1.56,0.64,1)',
      maxWidth: '340px',
      boxShadow: isError ? 'var(--glow-rose)' : 'var(--glow-emerald)',
    }}>
      <span style={{ fontSize: '16px' }}>{isError ? '✕' : '✓'}</span>
      {message}
    </motion.div>
  );
};

const fLabel = { fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' };

const LFG = () => {
  const { gameProfileId } = useParams();
  const navigate = useNavigate();

  const [posts, setPosts]             = useState([]);
  const [loading, setLoading]         = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [title, setTitle]               = useState('');
  const [description, setDescription]   = useState('');
  const [requiredRank, setRequiredRank] = useState('');
  const [playersNeeded, setPlayersNeeded] = useState(1);
  const [expiryTime, setExpiryTime]     = useState('');
  const [visibility, setVisibility]     = useState('Public');
  const [error, setError]               = useState('');
  const [formLoading, setFormLoading]   = useState(false);

  const [search, setSearch]     = useState('');
  const [rank, setRank]         = useState('');
  const [onlyOpen, setOnlyOpen] = useState(true);

  const [appliedLobbies, setAppliedLobbies] = useState([]);
  const [toastMsg, setToastMsg]   = useState('');
  const [toastType, setToastType] = useState('success');

  const showToast = (msg, type = 'success') => {
    setToastMsg(msg); setToastType(type);
    setTimeout(() => setToastMsg(''), 3500);
  };

  const fetchLFGFeed = async () => {
    setLoading(true);
    try {
      const params = { onlyOpen };
      if (search) params.search = search;
      if (rank)   params.rank   = rank;
      const response = await api.get(`/game/${gameProfileId}/lfg/feed`, { params });
      if (response.data?.data) setPosts(response.data.data.posts || []);
    } catch (e) { console.error('Failed to load LFG Feed', e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchLFGFeed(); }, [gameProfileId, onlyOpen]);

  const handleSearchSubmit = (e) => { e.preventDefault(); fetchLFGFeed(); };

  const handleCreateLobby = async (e) => {
    e.preventDefault(); setError(''); setFormLoading(true);
    try {
      await api.post(`/game/${gameProfileId}/lfg`, {
        title, description, requiredRank,
        playersNeeded: Number(playersNeeded),
        expiryTime: expiryTime ? new Date(expiryTime).toISOString() : undefined,
        visibility,
      });
      setIsModalOpen(false); setTitle(''); setDescription(''); setRequiredRank('');
      showToast('LFG Lobby created!');
      fetchLFGFeed();
    } catch (err) { setError(err.response?.data?.message || 'Failed to create LFG post'); }
    finally { setFormLoading(false); }
  };

  const applyToLobby = async (postId) => {
    try {
      await api.post(`/game/${gameProfileId}/lfg/${postId}/apply`);
      showToast('Applied to lobby!');
      setAppliedLobbies(prev => [...prev, postId]);
      fetchLFGFeed();
    } catch (err) { showToast(err.response?.data?.message || 'Failed to apply', 'error'); }
  };

  const getStatusInfo = (post) => {
    if (post.status === 'Closed')                          return { cls: 'badge-rose',    text: 'Closed' };
    if ((post.members?.length ?? 0) >= post.maxMembers)   return { cls: 'badge-indigo',  text: 'Full'   };
    return                                                        { cls: 'badge-emerald', text: 'Open'   };
  };

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
    >
      <AnimatePresence>
        {toastMsg && <Toast message={toastMsg} type={toastType} />}
      </AnimatePresence>

      {/* ── Filter Panel ──────────────────────────────────────────────── */}
      <div className="glass-panel" style={{ padding: '20px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '18px', flexWrap: 'wrap', gap: '14px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <span style={{ fontSize: '18px' }}>📡</span>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '800', letterSpacing: '-0.01em' }}>LFG Lobbies</h2>
            </div>
            <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '13px' }}>
              Browse and join open lobbies, or create your own.
            </p>
          </div>
          <button className="btn-cyan" onClick={() => setIsModalOpen(true)}>
            + Create Lobby
          </button>
        </div>

        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'flex-end' }}>
          <input
            type="text"
            className="glass-input"
            placeholder="Search lobby titles..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ flex: '1', minWidth: '180px' }}
          />
          <input
            type="text"
            className="glass-input"
            placeholder="Rank requirement..."
            value={rank}
            onChange={e => setRank(e.target.value)}
            style={{ flex: '1', minWidth: '150px' }}
          />
          <label style={{ display: 'flex', alignItems: 'center', gap: '7px', cursor: 'pointer', fontSize: '12px', color: 'var(--text-secondary)', userSelect: 'none', padding: '10px 14px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-glass)', borderRadius: 'var(--radius-md)', whiteSpace: 'nowrap' }}>
            <input type="checkbox" checked={onlyOpen} onChange={e => setOnlyOpen(e.target.checked)} style={{ width: 14, height: 14, cursor: 'pointer', accentColor: 'var(--accent-cyan)' }} />
            Open Lobbies Only
          </label>
          <button type="submit" className="btn-secondary" style={{ whiteSpace: 'nowrap' }}>
            🔍 Apply Filters
          </button>
        </form>
      </div>

      {/* ── Loading Skeletons ─────────────────────────────────────────── */}
      {loading && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
          {[1, 2, 3].map(i => (
            <div key={i} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="skeleton skeleton-text" style={{ width: '30%', height: '12px', borderRadius: '20px' }} />
              <div className="skeleton skeleton-text" style={{ width: '75%', height: '16px' }} />
              <div className="skeleton skeleton-text" style={{ width: '90%' }} />
              <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                <div className="skeleton" style={{ flex: 1, height: '32px', borderRadius: '8px' }} />
                <div className="skeleton" style={{ flex: 1, height: '32px', borderRadius: '8px' }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Empty State ───────────────────────────────────────────────── */}
      {!loading && posts.length === 0 && (
        <div className="glass-panel empty-state">
          <div className="empty-state-icon">📡</div>
          <p className="empty-state-title">No lobbies active</p>
          <p className="empty-state-subtitle">Be the first to create a public LFG lobby for this game!</p>
          <button className="btn-cyan" onClick={() => setIsModalOpen(true)} style={{ marginTop: '14px' }}>
            Create Lobby
          </button>
        </div>
      )}

      {/* ── Lobby Grid ────────────────────────────────────────────────── */}
      {!loading && posts.length > 0 && (
        <motion.div
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}
        >
          {posts.map((post) => {
            const alreadyApplied = appliedLobbies.includes(post._id);
            const isFull = (post.members?.length ?? 0) >= post.maxMembers;
            const status = getStatusInfo(post);

            return (
              <motion.div
                key={post._id}
                variants={cardVariants}
                whileHover={cardHover}
                className="glass-panel"
                style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}
              >
                {/* Author row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <img
                      src={post.leader?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${post.leader?.username}`}
                      alt=""
                      className="avatar"
                      style={{ width: '26px', height: '26px' }}
                    />
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600' }}>
                      {post.leader?.username}
                    </span>
                  </div>
                  <span className={`badge ${status.cls}`}>{status.text}</span>
                </div>

                {/* Title + description */}
                <div>
                  <h4 style={{ margin: '0 0 5px', fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)', letterSpacing: '-0.01em', lineHeight: 1.2 }}>
                    {post.title}
                  </h4>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '12px', margin: 0, lineHeight: 1.6, minHeight: '34px' }}>
                    {post.description}
                  </p>
                </div>

                {/* Stats row */}
                <div style={{ display: 'flex', gap: '12px', fontSize: '11px', padding: '10px 0', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>Rank Req.</span>
                    <strong style={{ color: 'var(--accent-cyan)' }}>{post.requiredRank || 'Any'}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>Members</span>
                    <strong style={{ color: 'var(--text-primary)' }}>{post.members?.length} / {post.maxMembers}</strong>
                  </div>
                </div>

                {/* Action buttons */}
                <div style={{ display: 'flex', gap: '8px', marginTop: 'auto' }}>
                  <button
                    className="btn-secondary"
                    onClick={() => navigate(`/game/${gameProfileId}/lfg/${post._id}`)}
                    style={{ flex: 1, padding: '8px' }}
                  >
                    View Details
                  </button>
                  <button
                    className="btn-cyan"
                    onClick={() => applyToLobby(post._id)}
                    disabled={alreadyApplied || isFull || post.status === 'Closed'}
                    style={{ flex: 1, padding: '8px' }}
                  >
                    {alreadyApplied ? 'Applied ✓' : isFull ? 'Full' : 'Join Lobby'}
                  </button>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {/* ── Create Lobby Modal ────────────────────────────────────────── */}
      <AnimatePresence>
      {isModalOpen && (
        <motion.div className="modal-overlay" variants={overlayVariants} initial="initial" animate="animate" exit="exit">
          <motion.div className="glass-panel" variants={modalVariants} initial="initial" animate="animate" exit="exit" style={{ width: '100%', maxWidth: '500px', padding: '28px 32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '800' }}>Create LFG Lobby</h3>
                <p style={{ margin: '3px 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>Find players for your next session</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'var(--bg-raised)', border: '1px solid var(--border-glass)', color: 'var(--text-muted)', width: 32, height: 32, borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.18s ease' }}
                onMouseEnter={e => { e.currentTarget.style.color = 'var(--text-primary)'; }}
                onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; }}
              >✕</button>
            </div>

            <div style={{ height: '1px', background: 'var(--border-subtle)', marginBottom: '22px' }} />

            {error && (
              <div style={{ background: 'var(--accent-rose-dim)', border: '1px solid rgba(244,63,94,0.30)', color: '#fca5a5', padding: '10px 14px', borderRadius: 'var(--radius-md)', fontSize: '13px', marginBottom: '16px' }}>
                {error}
              </div>
            )}

            <form onSubmit={handleCreateLobby} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <label style={fLabel}>Lobby Title</label>
                <input type="text" className="glass-input" placeholder="e.g. Need +1 Duelist for competitive" value={title} onChange={e => setTitle(e.target.value)} required />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <label style={fLabel}>Description</label>
                <textarea className="glass-input" rows="2" placeholder="Requirements, rules..." value={description} onChange={e => setDescription(e.target.value)} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={fLabel}>Players Needed</label>
                  <input type="number" className="glass-input" value={playersNeeded} onChange={e => setPlayersNeeded(e.target.value)} min="1" max="10" required />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={fLabel}>Required Rank</label>
                  <input type="text" className="glass-input" placeholder="e.g. Gold+" value={requiredRank} onChange={e => setRequiredRank(e.target.value)} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={fLabel}>Expiry Time</label>
                  <input type="datetime-local" className="glass-input" value={expiryTime} onChange={e => setExpiryTime(e.target.value)} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={fLabel}>Visibility</label>
                  <select className="glass-input" value={visibility} onChange={e => setVisibility(e.target.value)}>
                    <option value="Public">Public</option>
                    <option value="Private">Private</option>
                  </select>
                </div>
              </div>

              <div style={{ height: '1px', background: 'var(--border-subtle)', margin: '2px 0' }} />

              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="btn-cyan" style={{ flex: 1 }} disabled={formLoading}>
                  {formLoading ? 'Creating...' : 'Create Lobby'}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)} style={{ flex: 1 }}>
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </motion.div>
  );
};

export default LFG;
