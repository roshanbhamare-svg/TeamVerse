import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

// ── Tiny reusable toast ──────────────────────────────────────────────────────
const Toast = ({ message, type = 'success' }) => {
  if (!message) return null;
  const isError = type === 'error';
  return (
    <div style={{
      position: 'fixed', top: '24px', right: '24px', zIndex: 1100,
      background: isError
        ? 'rgba(239,68,68,0.15)'
        : 'linear-gradient(135deg,rgba(0,245,212,0.15),rgba(0,187,249,0.15))',
      border: `1px solid ${isError ? 'rgba(239,68,68,0.5)' : 'var(--accent-cyan)'}`,
      borderRadius: '10px', padding: '14px 22px',
      color: isError ? '#fca5a5' : 'var(--accent-cyan)',
      fontWeight: '600', fontSize: '14px',
      boxShadow: `0 0 20px ${isError ? 'rgba(239,68,68,0.2)' : 'rgba(0,245,212,0.3)'}`,
      backdropFilter: 'blur(12px)',
      display: 'flex', alignItems: 'center', gap: '10px',
      animation: 'fadeIn 0.3s ease',
    }}>
      <span style={{ fontSize: '18px' }}>{isError ? '⚠' : '✓'}</span>
      {message}
    </div>
  );
};

const Profile = () => {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [gameProfiles, setGameProfiles] = useState([]);
  const [profilesLoading, setProfilesLoading] = useState(true);

  const [isEditing, setIsEditing] = useState(false);
  const [editBio, setEditBio] = useState('');
  const [editCountry, setEditCountry] = useState('');
  const [editLanguages, setEditLanguages] = useState('');
  const [editDiscord, setEditDiscord] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: 'success' }), 3500);
  };

  useEffect(() => {
    const fetchProfiles = async () => {
      try {
        const res = await api.get('/game-profile/');
        if (res.data?.data) setGameProfiles(res.data.data);
      } catch (e) {
        console.error(e);
      } finally {
        setProfilesLoading(false);
      }
    };
    fetchProfiles();
  }, []);

  const startEdit = () => {
    setEditBio(user?.bio || '');
    setEditCountry(user?.country || '');
    setEditLanguages(Array.isArray(user?.languages) ? user.languages.join(', ') : (user?.languages || ''));
    setEditDiscord(user?.discordUsername || '');
    setIsEditing(true);
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    setUploadingAvatar(true);
    try {
      await api.post('/upload/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      await refreshUser();
      showToast('Avatar uploaded successfully!');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to upload avatar', 'error');
    } finally {
      setUploadingAvatar(false);
      e.target.value = ''; // Reset input
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const langs = editLanguages.split(',').map(l => l.trim()).filter(Boolean);
      await api.put('/profile/update-profile', {
        bio: editBio,
        country: editCountry,
        languages: langs,
        discordUsername: editDiscord
      });
      await refreshUser();
      setIsEditing(false);
      showToast('Profile updated successfully!');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const avatarSrc = user?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${user?.username}`;

  return (
    <div style={{ maxWidth: '860px', margin: '0 auto', padding: '40px 20px', display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <Toast message={toast.message} type={toast.type} />

      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 className="neon-text-purple" style={{ margin: 0, fontSize: '30px' }}>MY PROFILE</h1>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn-secondary" onClick={() => navigate(-1)}>← BACK</button>
          <button className="btn-danger" onClick={handleLogout}>LOG OUT</button>
        </div>
      </div>

      {/* ── Profile Card ── */}
      <div className="glass-panel" style={{ padding: '32px', display: 'flex', gap: '32px', alignItems: 'flex-start' }}>
        {/* Avatar */}
        <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
          <div style={{ position: 'relative', width: '100px', height: '100px', borderRadius: '50%', overflow: 'hidden', border: '3px solid var(--accent-cyan)' }}>
            <img
              src={avatarSrc}
              alt="avatar"
              style={{ width: '100%', height: '100%', objectFit: 'cover', background: 'rgba(255,255,255,0.1)', opacity: uploadingAvatar ? 0.5 : 1 }}
            />
            {uploadingAvatar && (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span className="spinner" style={{ width: '24px', height: '24px', border: '2px solid rgba(0, 245, 212, 0.3)', borderTopColor: 'var(--accent-cyan)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
              </div>
            )}
            <input 
              type="file" 
              accept="image/png, image/jpeg, image/webp" 
              onChange={handleAvatarUpload}
              disabled={uploadingAvatar}
              style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
              title="Click to upload new avatar"
            />
          </div>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center', maxWidth: '100px', wordBreak: 'break-all' }}>
            Click image to upload
          </span>
        </div>

        {/* Info */}
        {!isEditing ? (
          <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <h2 style={{ margin: '0 0 4px', color: '#fff', fontSize: '24px' }}>{user?.username}</h2>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '13px' }}>{user?.email}</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '4px' }}>
              <InfoRow label="Bio" value={user?.bio || '—'} />
              <InfoRow label="Country" value={user?.country || '—'} />
              <InfoRow label="Languages" value={Array.isArray(user?.languages) ? user.languages.join(', ') : (user?.languages || '—')} />
              <InfoRow label="Discord" value={user?.discordUsername || '—'} />
            </div>

            <button className="btn-cyan" onClick={startEdit} style={{ alignSelf: 'flex-start', marginTop: '8px' }}>
              ✏ EDIT PROFILE
            </button>
          </div>
        ) : (
          <form onSubmit={handleSave} style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h3 className="neon-text-cyan" style={{ margin: 0 }}>Edit Profile</h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Country</label>
                <input className="glass-input" value={editCountry} onChange={e => setEditCountry(e.target.value)} placeholder="e.g. India" />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Discord Username</label>
                <input className="glass-input" value={editDiscord} onChange={e => setEditDiscord(e.target.value)} placeholder="YourTag#1234" />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Languages (comma separated)</label>
              <input className="glass-input" value={editLanguages} onChange={e => setEditLanguages(e.target.value)} placeholder="English, Hindi" />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Bio</label>
              <textarea className="glass-input" rows="3" value={editBio} onChange={e => setEditBio(e.target.value)} placeholder="Tell others about yourself..." />
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button type="submit" className="btn-cyan" style={{ flex: 1 }} disabled={saving}>
                {saving ? 'Saving...' : 'SAVE CHANGES'}
              </button>
              <button type="button" className="btn-secondary" onClick={() => setIsEditing(false)} style={{ flex: 1 }}>CANCEL</button>
            </div>
          </form>
        )}
      </div>

      {/* ── Game Profiles ── */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 className="neon-text-cyan" style={{ margin: '0 0 16px' }}>GAME PROFILES</h3>
        {profilesLoading ? (
          <p style={{ color: 'var(--text-muted)' }}>Loading game profiles...</p>
        ) : gameProfiles.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No game profiles yet. Create one from the Dashboard!</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px' }}>
            {gameProfiles.map(prof => (
              <div key={prof._id} style={{
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid var(--border-glass)',
                borderRadius: '10px',
                padding: '16px',
                display: 'flex', flexDirection: 'column', gap: '8px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: '700', color: '#fff' }}>{prof.gameName}</span>
                  <span style={{ fontSize: '10px', background: 'rgba(157,78,221,0.2)', color: 'var(--accent-purple-glow)', padding: '2px 8px', borderRadius: '4px' }}>
                    {prof.visibility}
                  </span>
                </div>
                <InfoRow label="UID" value={prof.gameUID} />
                <InfoRow label="Rank" value={prof.rank || 'Unranked'} />
                <InfoRow label="Region" value={prof.region || 'Any'} />
                <InfoRow label="Play Style" value={prof.playStyle || '—'} />
                <InfoRow label="Preferred Role" value={prof.preferredRole || '—'} />
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:translateY(-8px); } to { opacity:1; transform:translateY(0); } }
      `}</style>
    </div>
  );
};

const InfoRow = ({ label, value }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
    <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</span>
    <span style={{ fontSize: '14px', color: '#fff' }}>{value}</span>
  </div>
);

export default Profile;
