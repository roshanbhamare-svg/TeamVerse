import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '../context/GameContext';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  pageVariants,
  staggerContainer,
  cardVariants,
  cardHover,
  cardTap,
  overlayVariants,
  modalVariants,
  fadeUpVariants,
  viewportOnce,
} from '../animations';

/* ── Game visual config ───────────────────────────────────────────────── */
const GAME_CONFIG = {
  valorant:      { color: '#ff4655', icon: '⚡', gradient: 'linear-gradient(135deg, #1a0a0c 0%, #3d0d15 50%, #1a0a0c 100%)' },
  league:        { color: '#c89b3c', icon: '⚔️', gradient: 'linear-gradient(135deg, #0a0f1a 0%, #1a2d0a 50%, #0a0f1a 100%)' },
  lol:           { color: '#c89b3c', icon: '⚔️', gradient: 'linear-gradient(135deg, #0a0f1a 0%, #1a2d0a 50%, #0a0f1a 100%)' },
  'counter':     { color: '#f0a500', icon: '🔫', gradient: 'linear-gradient(135deg, #0a0f1a 0%, #1a1a0a 50%, #0a0f1a 100%)' },
  cs:            { color: '#f0a500', icon: '🔫', gradient: 'linear-gradient(135deg, #0a0f1a 0%, #1a1a0a 50%, #0a0f1a 100%)' },
  apex:          { color: '#cd3333', icon: '🎯', gradient: 'linear-gradient(135deg, #1a0808 0%, #2d0f0f 50%, #1a0808 100%)' },
  dota:          { color: '#a30000', icon: '🗡️', gradient: 'linear-gradient(135deg, #0a0008 0%, #1a0010 50%, #0a0008 100%)' },
  default:       { color: '#00e5ff', icon: '🎮', gradient: 'linear-gradient(135deg, #080b12 0%, #0d1527 50%, #080b12 100%)' },
};

const getGameConfig = (name) => {
  const lower = (name || '').toLowerCase();
  for (const [key, val] of Object.entries(GAME_CONFIG)) {
    if (key !== 'default' && lower.includes(key)) return val;
  }
  return GAME_CONFIG.default;
};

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
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      style={{ minHeight: '100vh' }}
    >

      {/* ── Hero Section ───────────────────────────────────────────────── */}
      <div style={{
        background: 'linear-gradient(180deg, rgba(0,229,255,0.04) 0%, transparent 100%)',
        borderBottom: '1px solid var(--border-subtle)',
        padding: '48px 40px 36px',
      }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '24px', flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <span style={{
                fontSize: '10px', fontWeight: '700', letterSpacing: '0.1em',
                color: 'var(--accent-cyan)', textTransform: 'uppercase',
                background: 'rgba(0,229,255,0.08)', border: '1px solid rgba(0,229,255,0.18)',
                padding: '3px 10px', borderRadius: 'var(--radius-pill)',
              }}>
                TeamVerse Platform
              </span>
            </div>
            <h1 style={{
              margin: 0,
              fontSize: '34px',
              fontWeight: '800',
              letterSpacing: '-0.02em',
              color: 'var(--text-primary)',
              lineHeight: 1.15,
            }}>
              Welcome back,{' '}
              <span style={{
                background: 'linear-gradient(90deg, #818cf8, var(--accent-cyan))',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}>
                {user?.username}
              </span>
            </h1>
            <p style={{ margin: '8px 0 0', color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6 }}>
              Select a game profile to start matchmaking, join teams, and compete.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button className="btn-cyan" onClick={() => setIsModalOpen(true)}>
              + Add Profile
            </button>
            <button className="btn-secondary" onClick={() => navigate('/profile')}>
              My Profile
            </button>
            <button className="btn-secondary" onClick={logout}>
              Log Out
            </button>
          </div>
        </div>
      </div>

      {/* ── Profile Grid ───────────────────────────────────────────────── */}
      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '36px 40px' }}>

        {/* Section Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
          <h2 style={{ margin: 0, fontSize: '13px', fontWeight: '700', color: 'var(--text-secondary)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            Game Profiles
          </h2>
          {!loading && (
            <span style={{
              background: 'var(--bg-raised)', border: '1px solid var(--border-subtle)',
              color: 'var(--text-muted)', fontSize: '11px', fontWeight: '700',
              padding: '2px 8px', borderRadius: 'var(--radius-pill)',
            }}>
              {gameProfiles.length}
            </span>
          )}
          <div style={{ flex: 1, height: '1px', background: 'var(--border-subtle)' }} />
        </div>

        {/* Loading State */}
        {loading && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
            {[1, 2, 3].map(i => (
              <div key={i} className="glass-panel" style={{ overflow: 'hidden' }}>
                <div className="skeleton" style={{ height: '130px' }} />
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div className="skeleton skeleton-text" style={{ width: '50%', height: '16px' }} />
                  <div className="skeleton skeleton-text" style={{ width: '70%' }} />
                  <div className="skeleton skeleton-text" style={{ width: '40%' }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && gameProfiles.length === 0 && (
          <div className="glass-panel empty-state">
            <div className="empty-state-icon">🎮</div>
            <p className="empty-state-title">No Game Profiles</p>
            <p className="empty-state-subtitle">Add a game profile to start finding teammates and joining tournaments.</p>
            <button className="btn-cyan" onClick={() => setIsModalOpen(true)} style={{ marginTop: '16px' }}>
              Create Game Profile
            </button>
          </div>
        )}

        {/* Profile Cards */}
        {!loading && gameProfiles.length > 0 && (
          <motion.div
            variants={staggerContainer}
            initial="initial"
            animate="animate"
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}
          >
            {gameProfiles.map((profile) => {
              const cfg = getGameConfig(profile.gameName);
              return (
                <motion.div
                  key={profile._id}
                  variants={cardVariants}
                  whileHover={cardHover}
                  whileTap={cardTap}
                  className="glass-panel-interactive"
                  onClick={() => handleSelect(profile)}
                  style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', cursor: 'pointer' }}
                >
                  {/* Game Banner */}
                  <div style={{
                    height: '120px',
                    background: cfg.gradient,
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                  }}>
                    {/* decorative glow */}
                    <div style={{
                      position: 'absolute',
                      width: '140px', height: '140px',
                      borderRadius: '50%',
                      background: cfg.color,
                      opacity: 0.08,
                      filter: 'blur(40px)',
                    }} />
                    <span style={{ fontSize: '44px', position: 'relative', zIndex: 1 }}>{cfg.icon}</span>

                    {/* Overlay: game name + visibility badge */}
                    <div style={{
                      position: 'absolute',
                      bottom: 0, left: 0, right: 0,
                      background: 'linear-gradient(transparent, rgba(7,9,15,0.95))',
                      padding: '24px 16px 10px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-end',
                    }}>
                      <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: '#fff', letterSpacing: '-0.01em' }}>
                        {profile.gameName}
                      </h3>
                      <span className={`badge badge-${profile.visibility === 'Public' ? 'cyan' : 'muted'}`}>
                        {profile.visibility}
                      </span>
                    </div>
                  </div>

                  {/* Profile Stats */}
                  <div style={{ padding: '16px 18px', flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '0' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1px', background: 'var(--border-subtle)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                      {[
                        { label: 'Rank',   value: profile.rank || 'Unranked', accent: true },
                        { label: 'Level',  value: `Lv. ${profile.level}` },
                        { label: 'Region', value: profile.region || 'Any' },
                        { label: 'Style',  value: profile.playStyle || 'Any' },
                      ].map(stat => (
                        <div key={stat.label} style={{
                          padding: '10px 12px',
                          background: 'var(--bg-elevated)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '2px',
                        }}>
                          <span style={{ fontSize: '10px', fontWeight: '600', letterSpacing: '0.06em', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                            {stat.label}
                          </span>
                          <span style={{
                            fontSize: '13px', fontWeight: '700',
                            color: stat.accent ? cfg.color : 'var(--text-primary)',
                          }}>
                            {stat.value}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Role + Enter Button */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px', gap: '8px' }}>
                      {profile.preferredRole ? (
                        <span className="badge badge-indigo">
                          {profile.preferredRole}
                        </span>
                      ) : <span />}
                      <span style={{
                        fontSize: '11px', fontWeight: '700', letterSpacing: '0.06em',
                        color: 'var(--accent-cyan)',
                        display: 'flex', alignItems: 'center', gap: '4px',
                      }}>
                        ENTER →
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}

            {/* Add Profile Card */}
            <motion.div
              variants={cardVariants}
              whileHover={{ scale: 1.02, borderColor: 'rgba(0,229,255,0.30)', transition: { duration: 0.18 } }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setIsModalOpen(true)}
              style={{
                background: 'rgba(255,255,255,0.02)',
                border: '2px dashed var(--border-subtle)',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                minHeight: '220px',
                cursor: 'pointer',
                transition: 'all 0.20s ease',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'rgba(0,229,255,0.30)';
                e.currentTarget.style.background = 'rgba(0,229,255,0.03)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'var(--border-subtle)';
                e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
              }}
            >
              <div style={{
                width: '44px', height: '44px', borderRadius: '50%',
                border: '2px dashed rgba(0,229,255,0.25)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '22px', color: 'rgba(0,229,255,0.40)',
              }}>
                +
              </div>
              <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
                Add Game Profile
              </span>
            </motion.div>
          </motion.div>
        )}
      </div>

      {/* ── Add Profile Modal ────────────────────────────────────────────── */}
      <AnimatePresence>
      {isModalOpen && (
        <motion.div className="modal-overlay" variants={overlayVariants} initial="initial" animate="animate" exit="exit">
          <motion.div className="glass-panel" variants={modalVariants} initial="initial" animate="animate" exit="exit" style={{ width: '100%', maxWidth: '600px', padding: '28px 32px', maxHeight: '90vh', overflowY: 'auto' }}>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
                  Add Game Profile
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                  Create a new profile to join squads and tournaments.
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{
                  background: 'var(--bg-raised)', border: '1px solid var(--border-glass)',
                  color: 'var(--text-muted)', width: '32px', height: '32px',
                  borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                  fontSize: '16px', lineHeight: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'all 0.18s ease',
                }}
                onMouseEnter={e => { e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.background = 'var(--bg-overlay)'; }}
                onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'var(--bg-raised)'; }}
              >
                ✕
              </button>
            </div>

            <div style={{ height: '1px', background: 'var(--border-subtle)', marginBottom: '24px' }} />

            {error && (
              <div style={{
                background: 'var(--accent-rose-dim)', border: '1px solid rgba(244,63,94,0.30)',
                color: '#fca5a5', padding: '10px 14px', borderRadius: 'var(--radius-md)',
                marginBottom: '18px', fontSize: '13px',
              }}>
                {error}
              </div>
            )}

            <form onSubmit={handleCreateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Row 1 */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Game</label>
                  <select className="glass-input" value={gameName} onChange={e => setGameName(e.target.value)}>
                    <option value="Valorant">Valorant</option>
                    <option value="League of Legends">League of Legends</option>
                    <option value="Counter Strike 2">Counter Strike 2</option>
                    <option value="Apex Legends">Apex Legends</option>
                    <option value="Dota 2">Dota 2</option>
                  </select>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Game UID</label>
                  <input type="text" className="glass-input" placeholder="e.g. GamerTag#NA1" value={gameUID} onChange={e => setGameUID(e.target.value)} required />
                </div>
              </div>

              {/* Row 2 */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Level</label>
                  <input type="number" className="glass-input" value={level} onChange={e => setLevel(e.target.value)} min="1" required />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Rank</label>
                  <input type="text" className="glass-input" placeholder="e.g. Diamond 2" value={rank} onChange={e => setRank(e.target.value)} />
                </div>
              </div>

              {/* Row 3 */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Region</label>
                  <input type="text" className="glass-input" placeholder="e.g. North America" value={region} onChange={e => setRegion(e.target.value)} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Play Style</label>
                  <select className="glass-input" value={playStyle} onChange={e => setPlayStyle(e.target.value)}>
                    <option value="Casual">Casual</option>
                    <option value="Competitive">Competitive</option>
                    <option value="Hardcore">Hardcore</option>
                  </select>
                </div>
              </div>

              {/* Row 4 */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Preferred Role</label>
                  <input type="text" className="glass-input" placeholder="e.g. Duelist / Mid Lane" value={preferredRole} onChange={e => setPreferredRole(e.target.value)} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Play Time</label>
                  <input type="text" className="glass-input" placeholder="e.g. Evenings, Weekends" value={playTime} onChange={e => setPlayTime(e.target.value)} />
                </div>
              </div>

              {/* Row 5 */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Languages (comma separated)</label>
                <input type="text" className="glass-input" placeholder="e.g. English, Spanish" value={languages} onChange={e => setLanguages(e.target.value)} />
              </div>

              {/* Row 6 */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Looking For</label>
                  <select className="glass-input" value={lookingForMode} onChange={e => setLookingForMode(e.target.value)}>
                    <option value="Casual">Casual</option>
                    <option value="Tournament">Tournament</option>
                  </select>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Visibility</label>
                  <select className="glass-input" value={visibility} onChange={e => setVisibility(e.target.value)}>
                    <option value="Public">Public</option>
                    <option value="Private">Private</option>
                  </select>
                </div>
              </div>

              <div style={{ height: '1px', background: 'var(--border-subtle)', margin: '4px 0' }} />

              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="btn-cyan" style={{ flex: 1 }} disabled={formLoading}>
                  {formLoading ? 'Creating...' : 'Create Profile'}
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

export default Dashboard;
