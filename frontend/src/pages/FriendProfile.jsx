import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';

const FriendProfile = () => {
  const { friendId } = useParams();
  const navigate = useNavigate();
  
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchProfile = async () => {
    try {
      const gameProfilesRes = await api.get('/game-profile');
      if (gameProfilesRes.data?.data?.length > 0) {
        const gameProfileId = gameProfilesRes.data.data[0]._id;
        const res = await api.get(`/game/${gameProfileId}/friend/profile/${friendId}`);
        setProfile(res.data?.data);
      } else {
        setError('No active game profile found to load friends');
      }
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to load player profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [friendId]);

  const handleRemoveFriend = async () => {
    if (!window.confirm('Are you sure you want to remove this friend?')) return;
    try {
      const gameProfilesRes = await api.get('/game-profile');
      if (gameProfilesRes.data?.data?.length > 0) {
        const gameProfileId = gameProfilesRes.data.data[0]._id;
        await api.delete(`/game/${gameProfileId}/friend/${friendId}`);
        navigate(-1);
      }
    } catch (err) {
      alert('Failed to remove friend');
    }
  };

  if (loading) return (
    <div style={{ display: 'flex', gap: '28px', padding: '24px', animation: 'fadeInUp 0.4s ease' }}>
      <div className="glass-panel" style={{ flexGrow: 1, padding: '32px' }}>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center', marginBottom: '28px' }}>
          <div className="skeleton skeleton-avatar" style={{ width: 100, height: 100, borderRadius: '14px', flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div className="skeleton skeleton-text" style={{ width: '50%', height: 26, marginBottom: 10 }} />
            <div className="skeleton skeleton-text" style={{ width: '35%', height: 14, marginBottom: 8 }} />
            <div className="skeleton skeleton-text" style={{ width: '25%', height: 14 }} />
          </div>
        </div>
        <div className="skeleton skeleton-text" style={{ width: '30%', height: 18, marginBottom: 10 }} />
        <div className="skeleton" style={{ width: '100%', height: 70, borderRadius: 8, marginBottom: 24 }} />
        <div className="skeleton skeleton-text" style={{ width: '30%', height: 18, marginBottom: 12 }} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {[1,2].map(i => <div key={i} className="skeleton" style={{ height: 120, borderRadius: 10 }} />)}
        </div>
      </div>
    </div>
  );

  if (error) return (
    <div style={{ padding: '24px', animation: 'fadeInUp 0.4s ease' }}>
      <div className="glass-panel" style={{ padding: '40px', textAlign: 'center' }}>
        <div style={{ fontSize: '48px', marginBottom: '12px', opacity: 0.5 }}>⚠️</div>
        <h3 style={{ color: '#fca5a5', margin: '0 0 8px' }}>Profile Not Found</h3>
        <p style={{ color: 'var(--text-muted)', margin: '0 0 20px' }}>{error}</p>
        <button className="btn-secondary" onClick={() => navigate(-1)}>← Go Back</button>
      </div>
    </div>
  );

  if (!profile) return null;

  const { user, gameProfiles, friendsSince } = profile;

  return (
    <div style={{ display: 'flex', gap: '28px', padding: '24px', animation: 'fadeInUp 0.35s ease' }}>
      <div className="glass-panel" style={{ flexGrow: 1, padding: '32px', display: 'flex', flexDirection: 'column', gap: '28px' }}>
        
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          style={{
            alignSelf: 'flex-start',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--border-glass)',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            fontWeight: '600', fontSize: '12px',
            letterSpacing: '1px',
            padding: '6px 14px', borderRadius: '8px',
            transition: 'all 0.22s ease',
            display: 'flex', alignItems: 'center', gap: '6px',
          }}
          onMouseEnter={e => { e.currentTarget.style.color = '#fff'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
        >
          ← BACK
        </button>

        {/* Main Info */}
        <div style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <img 
              src={user.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.username}`}
              alt={user.username}
              style={{
                width: '100px', height: '100px', borderRadius: '16px',
                background: 'rgba(255,255,255,0.05)',
                border: '2px solid rgba(157,78,221,0.3)',
                boxShadow: '0 0 24px rgba(157,78,221,0.2)',
                objectFit: 'cover',
              }}
            />
            {/* Online indicator */}
            <div style={{
              position: 'absolute', bottom: 4, right: 4,
              width: 14, height: 14, borderRadius: '50%',
              background: '#10b981',
              border: '2px solid var(--bg-deep)',
              boxShadow: '0 0 8px rgba(16,185,129,0.6)',
            }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
              <h2 className="neon-text-purple" style={{ margin: 0, fontSize: '24px' }}>
                @{user.username.toUpperCase()}
              </h2>
              {friendsSince && (
                <span className="badge badge-green" style={{ fontSize: '10px' }}>
                  ✓ Friend
                </span>
              )}
            </div>
            {user.discordUsername && (
              <p style={{ color: 'var(--text-muted)', margin: '0 0 4px', fontSize: '13px' }}>
                🎮 Discord: <strong style={{ color: '#fff' }}>{user.discordUsername}</strong>
              </p>
            )}
            {user.country && (
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '0 0 4px' }}>
                🌍 {user.country}
              </p>
            )}
            {friendsSince && (
              <p style={{ color: 'var(--text-muted)', fontSize: '12px', margin: 0 }}>
                Friends since {new Date(friendsSince).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            )}
          </div>
        </div>

        <hr className="glow-divider" />

        {/* Bio */}
        <div>
          <h4 style={{ margin: '0 0 10px', color: 'var(--accent-cyan)', fontSize: '12px', fontWeight: '700', letterSpacing: '1.5px', textTransform: 'uppercase' }}>
            📝 About
          </h4>
          <div style={{
            background: 'rgba(255,255,255,0.025)',
            border: '1px solid rgba(255,255,255,0.06)',
            padding: '16px', borderRadius: '10px',
            color: user.bio ? 'var(--text-main)' : 'var(--text-muted)',
            fontSize: '14px',
            lineHeight: '1.7',
            fontStyle: user.bio ? 'normal' : 'italic',
          }}>
            {user.bio || 'This player hasn\'t written a bio yet.'}
          </div>
        </div>

        {/* Game Profiles */}
        {gameProfiles && gameProfiles.length > 0 && (
          <div>
            <h4 style={{ margin: '0 0 14px', color: 'var(--accent-cyan)', fontSize: '12px', fontWeight: '700', letterSpacing: '1.5px', textTransform: 'uppercase' }}>
              🎮 Game Profiles
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
              {gameProfiles.map((gp) => (
                <div key={gp._id} style={{
                  border: '1px solid var(--border-glass)',
                  padding: '18px',
                  borderRadius: '12px',
                  background: 'rgba(0,0,0,0.2)',
                  transition: 'all 0.25s ease',
                  cursor: 'default',
                }}
                  onMouseEnter={e => {
                    e.currentTarget.style.borderColor = 'rgba(157,78,221,0.4)';
                    e.currentTarget.style.background = 'rgba(157,78,221,0.05)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.borderColor = 'var(--border-glass)';
                    e.currentTarget.style.background = 'rgba(0,0,0,0.2)';
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                    <h5 style={{ margin: 0, fontSize: '15px', color: '#fff', fontWeight: '800' }}>{gp.gameName}</h5>
                    <span className="badge badge-cyan">{gp.rank || 'Unranked'}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Game UID</span>
                      <span style={{ fontWeight: '600', fontFamily: 'monospace', fontSize: '12px', color: 'var(--accent-cyan)', opacity: 0.8 }}>{gp.gameUID}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Level</span>
                      <span style={{ fontWeight: '700', color: 'var(--accent-purple-glow)' }}>{gp.level}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Region</span>
                      <span style={{ fontWeight: '600' }}>{gp.region || '—'}</span>
                    </div>
                    {gp.preferredRole && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Role</span>
                        <span style={{ fontWeight: '600' }}>{gp.preferredRole}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div style={{ marginTop: 'auto', paddingTop: '20px', borderTop: '1px solid var(--border-glass)', display: 'flex', gap: '12px' }}>
          <button className="btn-danger" onClick={handleRemoveFriend} style={{ padding: '10px 24px' }}>
            🗑️ REMOVE FRIEND
          </button>
          <button className="btn-secondary" onClick={() => navigate(-1)} style={{ padding: '10px 24px' }}>
            ← GO BACK
          </button>
        </div>
      </div>
    </div>
  );
};

export default FriendProfile;
