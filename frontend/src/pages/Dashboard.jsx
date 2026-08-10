import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '../context/GameContext';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { overlayVariants, modalVariants } from '../animations';
import Header from '../components/Dashboard/Header';
import HeroBanner from '../components/Dashboard/HeroBanner';
import GameCard from '../components/Dashboard/GameCard';
import './Dashboard.css';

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

  useEffect(() => { fetchGameProfiles(); }, []);

  const handleSelect = (profile) => {
    selectActiveProfile(profile);
    navigate(`/game/${profile._id}/friends`);
  };

  const handleCreateProfile = async (e) => {
    e.preventDefault();
    setError('');
    setFormLoading(true);
    const parsedLanguages = languages.split(',').map(l => l.trim()).filter(Boolean);
    try {
      await createGameProfile({ gameName, gameUID, level: Number(level), rank, region, preferredRole, playStyle, languages: parsedLanguages, playTime, lookingForMode, visibility });
      setIsModalOpen(false);
      setGameUID(''); setRank(''); setRegion(''); setPreferredRole(''); setLanguages(''); setPlayTime('');
    } catch (err) {
      setError(err || 'Failed to create game profile');
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div className="dashboard-container">
      <Header onAddProfile={() => setIsModalOpen(true)} onLogout={logout} />
      
      <HeroBanner username={user?.username} />

      <main className="dashboard-grid">
        <div className="grid-header">
          <h2 className="grid-title">Game Profiles {!loading && `(${gameProfiles.length})`}</h2>
        </div>

        {loading ? (
          <div className="grid-container">
            {[1, 2, 3].map(i => (
              <div key={i} className="game-card" style={{ height: '240px', background: 'rgba(255,255,255,0.02)' }} />
            ))}
          </div>
        ) : gameProfiles.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', background: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.05)' }}>
            <span style={{ fontSize: '48px', display: 'block', marginBottom: '16px' }}>🎮</span>
            <h3 style={{ margin: '0 0 8px', fontSize: '20px' }}>No Game Profiles</h3>
            <p style={{ color: 'rgba(255,255,255,0.6)', margin: '0 0 24px' }}>Add a game profile to start finding teammates.</p>
            <button className="btn-primary-action" style={{ padding: '12px 24px', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }} onClick={() => setIsModalOpen(true)}>
              Create Profile
            </button>
          </div>
        ) : (
          <div className="grid-container">
            {gameProfiles.map((profile) => (
              <GameCard key={profile._id} profile={profile} onSelect={handleSelect} />
            ))}
          </div>
        )}
      </main>

      {/* Add Profile Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div className="modal-overlay" variants={overlayVariants} initial="initial" animate="animate" exit="exit" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <motion.div className="glass-panel" variants={modalVariants} initial="initial" animate="animate" exit="exit" style={{ background: '#0a0a0c', border: '1px solid rgba(255,255,255,0.1)', width: '100%', maxWidth: '600px', padding: '28px 32px', borderRadius: '16px', maxHeight: '90vh', overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#fff' }}>Add Game Profile</h2>
                  <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'rgba(255,255,255,0.6)' }}>Create a new profile to join squads.</p>
                </div>
                <button onClick={() => setIsModalOpen(false)} style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: '20px', cursor: 'pointer' }}>✕</button>
              </div>

              {error && <div style={{ color: '#ff4655', background: 'rgba(255,70,85,0.1)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>{error}</div>}

              <form onSubmit={handleCreateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '11px', fontWeight: '700', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>Game</label>
                    <select className="search-input" value={gameName} onChange={e => setGameName(e.target.value)}>
                      <option value="Valorant">Valorant</option>
                      <option value="League of Legends">League of Legends</option>
                      <option value="Counter-Strike 2">Counter-Strike 2</option>
                      <option value="Apex Legends">Apex Legends</option>
                      <option value="Dota 2">Dota 2</option>
                      <option value="PUBG">PUBG</option>
                      <option value="Free Fire">Free Fire</option>
                      <option value="COD">COD</option>
                      <option value="GTA V">GTA V</option>
                      <option value="Minecraft">Minecraft</option>
                      <option value="Elden Ring">Elden Ring</option>
                      <option value="RDR 2">RDR 2</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '11px', fontWeight: '700', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>Game UID</label>
                    <input type="text" className="search-input" placeholder="e.g. GamerTag#NA1" value={gameUID} onChange={e => setGameUID(e.target.value)} required />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '11px', fontWeight: '700', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>Level</label>
                    <input type="number" className="search-input" value={level} onChange={e => setLevel(e.target.value)} min="1" required />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '11px', fontWeight: '700', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>Rank</label>
                    <input type="text" className="search-input" placeholder="e.g. Diamond 2" value={rank} onChange={e => setRank(e.target.value)} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '11px', fontWeight: '700', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>Region</label>
                    <input type="text" className="search-input" placeholder="e.g. North America" value={region} onChange={e => setRegion(e.target.value)} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '11px', fontWeight: '700', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>Play Style</label>
                    <select className="search-input" value={playStyle} onChange={e => setPlayStyle(e.target.value)}>
                      <option value="Casual">Casual</option>
                      <option value="Competitive">Competitive</option>
                      <option value="Hardcore">Hardcore</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '11px', fontWeight: '700', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>Preferred Role</label>
                    <input type="text" className="search-input" placeholder="e.g. Duelist" value={preferredRole} onChange={e => setPreferredRole(e.target.value)} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '11px', fontWeight: '700', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>Play Time</label>
                    <input type="text" className="search-input" placeholder="e.g. Evenings" value={playTime} onChange={e => setPlayTime(e.target.value)} />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>Languages</label>
                  <input type="text" className="search-input" placeholder="e.g. English, Spanish" value={languages} onChange={e => setLanguages(e.target.value)} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '11px', fontWeight: '700', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>Looking For</label>
                    <select className="search-input" value={lookingForMode} onChange={e => setLookingForMode(e.target.value)}>
                      <option value="Casual">Casual</option>
                      <option value="Tournament">Tournament</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '11px', fontWeight: '700', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>Visibility</label>
                    <select className="search-input" value={visibility} onChange={e => setVisibility(e.target.value)}>
                      <option value="Public">Public</option>
                      <option value="Private">Private</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                  <button type="submit" className="btn-primary-action" style={{ flex: 1, border: 'none', padding: '12px' }} disabled={formLoading}>
                    {formLoading ? 'Creating...' : 'Create Profile'}
                  </button>
                  <button type="button" className="btn-ghost" onClick={() => setIsModalOpen(false)} style={{ flex: 1, padding: '12px' }}>
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Dashboard;
