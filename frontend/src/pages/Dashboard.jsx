import React, { useEffect, useState } from 'react';
import { useGame } from '../context/GameContext';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
  const { gameProfiles, loading, fetchGameProfiles, createGameProfile, selectActiveProfile } = useGame();
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [gameName, setGameName] = useState('Valorant');
  const [gameUID, setGameUID] = useState('');
  const [level, setLevel] = useState(1);
  const [rank, setRank] = useState('');
  const [region, setRegion] = useState('');
  const [preferredRole, setPreferredRole] = useState('');
  const [playStyle, setPlayStyle] = useState('Casual');
  const [languages, setLanguages] = useState('');
  const [playTime, setPlayTime] = useState('');
  const [lookingForMode, setLookingForMode] = useState('Casual');
  const [visibility, setVisibility] = useState('Public');
  const [error, setError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchGameProfiles();
  }, []);

  const handleSelect = (profile) => {
    selectActiveProfile(profile);
    navigate(`/game/${profile._id}/friends`);
  };

  const handleCreateProfile = async (e) => {
    e.preventDefault();
    setError('');
    setFormLoading(true);

    const parsedLanguages = languages
      .split(',')
      .map((l) => l.trim())
      .filter((l) => l !== '');

    try {
      await createGameProfile({
        gameName,
        gameUID,
        level: Number(level),
        rank,
        region,
        preferredRole,
        playStyle,
        languages: parsedLanguages,
        playTime,
        lookingForMode,
        visibility
      });
      setIsModalOpen(false);
      // Reset form
      setGameUID('');
      setRank('');
      setRegion('');
      setPreferredRole('');
      setLanguages('');
      setPlayTime('');
    } catch (err) {
      setError(err || 'Failed to create game profile');
    } finally {
      setFormLoading(false);
    }
  };

  // Mock game banner placeholders that look premium
  const getGameBanner = (name) => {
    const game = name.toLowerCase();
    if (game.includes('val')) return 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=600&q=80';
    if (game.includes('league') || game.includes('lol')) return 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=600&q=80';
    if (game.includes('counter') || game.includes('cs')) return 'https://images.unsplash.com/photo-1552820728-8b83bb6b773f?auto=format&fit=crop&w=600&q=80';
    return 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=600&q=80';
  };

  return (
    <div style={{ padding: '40px 20px', position: 'relative' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
        <div>
          <h1 className="neon-text-purple" style={{ margin: 0, fontSize: '36px' }}>TEAMVERSE DISCOVERY</h1>
          <p style={{ color: 'var(--text-muted)' }}>Welcome back, <strong style={{ color: '#fff' }}>{user?.username}</strong>. Choose a game profile to start matchmaking.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn-cyan" onClick={() => setIsModalOpen(true)}>+ ADD GAME PROFILE</button>
          <button className="btn-primary" onClick={() => navigate('/profile')}>PROFILE</button>
          <button className="btn-secondary" onClick={logout}>LOG OUT</button>
        </div>
      </div>

      {loading && <p style={{ color: 'var(--text-muted)' }}>Loading game profiles...</p>}

      {!loading && gameProfiles.length === 0 && (
        <div className="glass-panel" style={{ padding: '60px', textAlign: 'center' }}>
          <h3>NO GAME PROFILES FOUND</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>You need to add at least one game profile to start participating in squads or matching up with players.</p>
          <button className="btn-primary" onClick={() => setIsModalOpen(true)}>Create Game Profile</button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '24px' }}>
        {gameProfiles.map((profile) => (
          <div 
            key={profile._id} 
            className="glass-panel"
            onClick={() => handleSelect(profile)}
            style={{ 
              overflow: 'hidden', 
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              display: 'flex',
              flexDirection: 'column'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-5px)';
              e.currentTarget.style.boxShadow = 'var(--shadow-neon)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <div style={{ height: '140px', position: 'relative' }}>
              <img 
                src={getGameBanner(profile.gameName)} 
                alt={profile.gameName}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div style={{ 
                position: 'absolute', 
                bottom: 0, 
                left: 0, 
                right: 0, 
                background: 'linear-gradient(transparent, rgba(0,0,0,0.8))', 
                padding: '12px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-end'
              }}>
                <h3 style={{ margin: 0, color: '#fff', fontSize: '20px' }}>{profile.gameName}</h3>
                <span style={{ fontSize: '12px', background: 'var(--accent-purple)', padding: '2px 8px', borderRadius: '4px', color: '#fff' }}>
                  {profile.visibility}
                </span>
              </div>
            </div>

            <div style={{ padding: '20px', flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Rank</span>
                <span style={{ fontWeight: '600', color: 'var(--accent-cyan)' }}>{profile.rank || 'Unranked'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Level</span>
                <span style={{ fontWeight: '600' }}>{profile.level}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Region</span>
                <span>{profile.region || 'Any'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Play Style</span>
                <span>{profile.playStyle || 'Any'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Preferred Role</span>
                <span>{profile.preferredRole || 'Any'}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div style={{ 
          position: 'fixed', 
          top: 0, 
          left: 0, 
          right: 0, 
          bottom: 0, 
          background: 'rgba(0,0,0,0.8)', 
          zIndex: 999, 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center',
          padding: '20px'
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '600px', padding: '30px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h2 className="neon-text-purple" style={{ margin: 0 }}>ADD GAME PROFILE</h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', color: '#fff', fontSize: '24px', cursor: 'pointer' }}
              >
                &times;
              </button>
            </div>

            {error && (
              <div style={{ 
                background: 'rgba(239, 68, 68, 0.15)', 
                border: '1px solid rgba(239, 68, 68, 0.4)', 
                color: '#fca5a5', 
                padding: '12px', 
                borderRadius: '6px', 
                marginBottom: '20px' 
              }}>
                {error}
              </div>
            )}

            <form onSubmit={handleCreateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Game Name</label>
                  <select 
                    className="glass-input" 
                    value={gameName} 
                    onChange={(e) => setGameName(e.target.value)}
                  >
                    <option value="Valorant">Valorant</option>
                    <option value="League of Legends">League of Legends</option>
                    <option value="Counter Strike 2">Counter Strike 2</option>
                    <option value="Apex Legends">Apex Legends</option>
                    <option value="Dota 2">Dota 2</option>
                  </select>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Game UID</label>
                  <input 
                    type="text" 
                    className="glass-input" 
                    placeholder="e.g. GamerTag#NA1"
                    value={gameUID}
                    onChange={(e) => setGameUID(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Level</label>
                  <input 
                    type="number" 
                    className="glass-input" 
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    min="1"
                    required
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Rank</label>
                  <input 
                    type="text" 
                    className="glass-input" 
                    placeholder="e.g. Diamond 2"
                    value={rank}
                    onChange={(e) => setRank(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Region</label>
                  <input 
                    type="text" 
                    className="glass-input" 
                    placeholder="e.g. North America"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Play Style</label>
                  <select 
                    className="glass-input" 
                    value={playStyle} 
                    onChange={(e) => setPlayStyle(e.target.value)}
                  >
                    <option value="Casual">Casual</option>
                    <option value="Competitive">Competitive</option>
                    <option value="Hardcore">Hardcore</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Preferred Role</label>
                  <input 
                    type="text" 
                    className="glass-input" 
                    placeholder="e.g. Duelist / Mid Lane"
                    value={preferredRole}
                    onChange={(e) => setPreferredRole(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Play Time Preferred</label>
                  <input 
                    type="text" 
                    className="glass-input" 
                    placeholder="e.g. Evenings, Weekends"
                    value={playTime}
                    onChange={(e) => setPlayTime(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label>Languages (comma separated)</label>
                <input 
                  type="text" 
                  className="glass-input" 
                  placeholder="e.g. English, Spanish"
                  value={languages}
                  onChange={(e) => setLanguages(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Looking For Mode</label>
                  <select 
                    className="glass-input" 
                    value={lookingForMode} 
                    onChange={(e) => setLookingForMode(e.target.value)}
                  >
                    <option value="Casual">Casual</option>
                    <option value="Tournament">Tournament</option>
                  </select>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Visibility</label>
                  <select 
                    className="glass-input" 
                    value={visibility} 
                    onChange={(e) => setVisibility(e.target.value)}
                  >
                    <option value="Public">Public</option>
                    <option value="Private">Private</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                <button type="submit" className="btn-cyan" style={{ flex: 1 }} disabled={formLoading}>
                  {formLoading ? 'CREATING...' : 'CREATE PROFILE'}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)} style={{ flex: 1 }}>
                  CANCEL
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
