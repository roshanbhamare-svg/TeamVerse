import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const CompleteProfile = () => {
  const { user, completeProfile } = useAuth();
  const navigate = useNavigate();

  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [country, setCountry] = useState(user?.country || '');
  const [languages, setLanguages] = useState(user?.languages?.join(', ') || '');
  const [discordUsername, setDiscordUsername] = useState(user?.discordUsername || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const parsedLanguages = languages
      .split(',')
      .map((l) => l.trim())
      .filter((l) => l !== '');

    try {
      await completeProfile({
        avatar,
        bio,
        country,
        languages: parsedLanguages,
        discordUsername,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err || 'Failed to complete profile');
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarSelect = (url) => {
    setAvatar(url);
  };

  // Preset avatars for ease of demonstration/beautiful mockups
  const avatarPresets = [
    'https://api.dicebear.com/7.x/bottts/svg?seed=gaming1',
    'https://api.dicebear.com/7.x/bottts/svg?seed=gaming2',
    'https://api.dicebear.com/7.x/bottts/svg?seed=gaming3',
    'https://api.dicebear.com/7.x/bottts/svg?seed=gaming4',
  ];

  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 20px' }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: '600px', padding: '40px' }}>
        <h2 className="neon-text-purple" style={{ textAlign: 'center', marginBottom: '8px' }}>
          COMPLETE YOUR PROFILE
        </h2>
        <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: '32px' }}>
          You must set up your profile details before entering TeamVerse.
        </p>

        {error && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            color: '#fca5a5',
            padding: '12px',
            borderRadius: '6px',
            marginBottom: '20px',
            textAlign: 'center'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Choose an Avatar or Paste URL
            </label>
            <div style={{ display: 'flex', gap: '16px', marginBottom: '12px' }}>
              {avatarPresets.map((preset, index) => (
                <img
                  key={index}
                  src={preset}
                  alt={`preset-${index}`}
                  style={{
                    width: '60px',
                    height: '60px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    border: avatar === preset ? '2px solid var(--accent-cyan)' : '2px solid transparent',
                    background: 'rgba(255, 255, 255, 0.05)',
                    padding: '4px'
                  }}
                  onClick={() => handleAvatarSelect(preset)}
                />
              ))}
            </div>
            <input
              type="text"
              className="glass-input"
              placeholder="Or enter custom image URL"
              value={avatar}
              onChange={(e) => setAvatar(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Discord Username
            </label>
            <input
              type="text"
              className="glass-input"
              placeholder="e.g. gamer_tag#1234"
              value={discordUsername}
              onChange={(e) => setDiscordUsername(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Country
            </label>
            <input
              type="text"
              className="glass-input"
              placeholder="e.g. United States"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Languages Spoken (comma separated)
            </label>
            <input
              type="text"
              className="glass-input"
              placeholder="e.g. English, Spanish"
              value={languages}
              onChange={(e) => setLanguages(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Bio Description
            </label>
            <textarea
              className="glass-input"
              placeholder="Tell other players about your playstyle, goals, etc."
              rows="4"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              style={{ resize: 'vertical', fontFamily: 'inherit' }}
              required
            />
          </div>

          <button type="submit" className="btn-primary" disabled={loading} style={{ padding: '12px', fontSize: '16px' }}>
            {loading ? 'SAVING...' : 'SAVE & CONTINUE'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CompleteProfile;
