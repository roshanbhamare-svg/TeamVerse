import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';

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

const LFG = () => {
  const { gameProfileId } = useParams();
  const navigate = useNavigate();

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Create LFG fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [requiredRank, setRequiredRank] = useState('');
  const [playersNeeded, setPlayersNeeded] = useState(1);
  const [expiryTime, setExpiryTime] = useState('');
  const [visibility, setVisibility] = useState('Public');
  const [error, setError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  // Search Filters
  const [search, setSearch] = useState('');
  const [rank, setRank] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(true);

  // Applied tracking
  const [appliedLobbies, setAppliedLobbies] = useState([]);
  const [toastMsg, setToastMsg] = useState('');
  const [toastType, setToastType] = useState('success');

  const showToast = (msg, type = 'success') => {
    setToastMsg(msg);
    setToastType(type);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const fetchLFGFeed = async () => {
    setLoading(true);
    try {
      const params = {
        onlyOpen
      };
      if (search) params.search = search;
      if (rank) params.rank = rank;

      const response = await api.get(`/game/${gameProfileId}/lfg/feed`, { params });
      if (response.data && response.data.data) {
        setPosts(response.data.data.posts || []);
      }
    } catch (e) {
      console.error("Failed to load LFG Feed", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLFGFeed();
  }, [gameProfileId, onlyOpen]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchLFGFeed();
  };

  const handleCreateLobby = async (e) => {
    e.preventDefault();
    setError('');
    setFormLoading(true);

    try {
      await api.post(`/game/${gameProfileId}/lfg`, {
        title,
        description,
        requiredRank,
        playersNeeded: Number(playersNeeded),
        expiryTime: expiryTime ? new Date(expiryTime).toISOString() : undefined,
        visibility
      });
      setIsModalOpen(false);
      setTitle('');
      setDescription('');
      setRequiredRank('');
      showToast('LFG Lobby created successfully!');
      fetchLFGFeed();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create LFG post');
    } finally {
      setFormLoading(false);
    }
  };

  const applyToLobby = async (postId) => {
    try {
      await api.post(`/game/${gameProfileId}/lfg/${postId}/apply`);
      showToast('Applied to lobby successfully!');
      setAppliedLobbies(prev => [...prev, postId]);
      fetchLFGFeed();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to apply to lobby', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      <Toast message={toastMsg} type={toastType} />
      
      {/* Filters Banner */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2 className="neon-text-purple" style={{ margin: 0 }}>LOBBY FINDER (LFG)</h2>
            <p style={{ color: 'var(--text-muted)', margin: '4px 0 0' }}>Join open lobbies looking for players instantly.</p>
          </div>
          <button className="btn-cyan" onClick={() => setIsModalOpen(true)}>+ CREATE LOBBY</button>
        </div>

        <form onSubmit={handleSearchSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px', alignItems: 'center' }}>
          <input type="text" className="glass-input" placeholder="Search lobby titles..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <input type="text" className="glass-input" placeholder="Rank Requirement..." value={rank} onChange={(e) => setRank(e.target.value)} />
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
            <input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} />
            Only Show Open Lobbies
          </label>
          
          <button type="submit" className="btn-cyan">APPLY FILTERS</button>
        </form>
      </div>

      {loading && <p style={{ color: 'var(--text-muted)' }}>Loading lobbies...</p>}

      {!loading && posts.length === 0 && (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center' }}>
          <h4>NO ACTIVE LOBBIES FOUND</h4>
          <p style={{ color: 'var(--text-muted)' }}>No public LFG lobbies are active at the moment. Create your own lobby above!</p>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
        {posts.map((post) => {
          const alreadyApplied = appliedLobbies.includes(post._id);
          return (
            <div
              key={post._id}
              className="glass-panel"
              style={{
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <img src={post.leader?.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=avatar'} alt="" style={{ width: '28px', height: '28px', borderRadius: '50%' }} />
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{post.leader?.username}</span>
                </div>
                <span style={{ fontSize: '10px', background: 'rgba(0, 245, 212, 0.15)', color: 'var(--accent-cyan)', padding: '2px 8px', borderRadius: '4px' }}>
                  {post.status}
                </span>
              </div>

              <h4 style={{ margin: 0, color: '#fff', fontSize: '17px' }}>{post.title}</h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: 0, minHeight: '36px' }}>{post.description}</p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', borderTop: '1px solid var(--border-glass)', paddingTop: '12px', marginBottom: '12px' }}>
                <span>Required Rank: <strong style={{ color: 'var(--accent-cyan)' }}>{post.requiredRank || 'Any'}</strong></span>
                <span>Members in Lobby: <strong>{post.members?.length} / {post.maxMembers}</strong></span>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: 'auto' }}>
                <button className="btn-primary" onClick={() => navigate(`/game/${gameProfileId}/lfg/${post._id}`)} style={{ flex: 1, padding: '8px', fontSize: '12px' }}>
                  View Details
                </button>
                <button 
                  className="btn-cyan" 
                  onClick={() => applyToLobby(post._id)} 
                  disabled={alreadyApplied}
                  style={{ 
                    flex: 1, 
                    padding: '8px', 
                    fontSize: '12px',
                    opacity: alreadyApplied ? 0.6 : 1,
                    cursor: alreadyApplied ? 'not-allowed' : 'pointer'
                  }}
                >
                  {alreadyApplied ? 'Applied ✓' : 'Join Lobby'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {isModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.8)', zIndex: 999,
          display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px'
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px', padding: '30px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 className="neon-text-purple" style={{ margin: 0 }}>CREATE LFG POST</h3>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', fontSize: '24px', cursor: 'pointer' }}>&times;</button>
            </div>

            {error && <div className="error-banner">{error}</div>}

            <form onSubmit={handleCreateLobby} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label>Lobby Title</label>
                <input type="text" className="glass-input" placeholder="e.g. Need +1 Duelist for competitive" value={title} onChange={(e) => setTitle(e.target.value)} required />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label>Lobby Description</label>
                <textarea className="glass-input" rows="2" placeholder="Squad rules, description..." value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Players Needed</label>
                  <input type="number" className="glass-input" value={playersNeeded} onChange={(e) => setPlayersNeeded(e.target.value)} min="1" max="10" required />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Required Rank</label>
                  <input type="text" className="glass-input" placeholder="e.g. Gold+" value={requiredRank} onChange={(e) => setRequiredRank(e.target.value)} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Expiry Time</label>
                  <input type="datetime-local" className="glass-input" value={expiryTime} onChange={(e) => setExpiryTime(e.target.value)} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Visibility</label>
                  <select className="glass-input" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                    <option value="Public">Public</option>
                    <option value="Private">Private</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                <button type="submit" className="btn-cyan" style={{ flex: 1 }} disabled={formLoading}>
                  {formLoading ? 'Creating...' : 'CREATE LOBBY'}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)} style={{ flex: 1 }}>CANCEL</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LFG;
