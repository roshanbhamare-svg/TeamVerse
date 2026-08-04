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
      const response = await api.get(`/game-profile`); // Fetching custom context helper
      // However the backend has `/api/v1/game/:gameProfileId/friend/profile/:friendId` or similar
      // Since it is scoped, we can pass any valid gameProfileId to resolve context
      // Let's resolve active game profiles first or read context if we want to query mutual friend profile
      // Recall: FriendRoute maps: /api/v1/game/:gameProfileId/friend/profile/:friendId
      // We can grab any valid gameProfileId or pass a default game context.
      // Let's list the profiles of this user to find an active game profile id
      const gameProfilesRes = await api.get('/game-profile');
      if (gameProfilesRes.data?.data?.length > 0) {
        const gameProfileId = gameProfilesRes.data.data[0]._id;
        const res = await api.get(`/game/${gameProfileId}/friend/profile/${friendId}`);
        setProfile(res.data?.data);
      } else {
        setError('No active game profile found to load friends');
      }
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to load friend profile');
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
        alert('Friend removed successfully');
        navigate('/dashboard');
      }
    } catch (err) {
      alert('Failed to remove friend');
    }
  };

  if (loading) return <p style={{ color: 'var(--text-muted)' }}>Loading profile...</p>;
  if (error) return <div className="glass-panel" style={{ padding: '20px', color: '#fca5a5' }}>{error}</div>;
  if (!profile) return null;

  const { user, gameProfiles, friendsSince } = profile;

  return (
    <div style={{ display: 'flex', gap: '30px', padding: '20px' }}>
      <div className="glass-panel" style={{ flexGrow: 1, padding: '30px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* Main Info */}
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <img 
            src={user.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=avatar'} 
            alt={user.username}
            style={{ width: '100px', height: '100px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', padding: '8px' }}
          />
          <div>
            <h2 className="neon-text-purple" style={{ margin: 0 }}>@{user.username.toUpperCase()}</h2>
            <p style={{ color: 'var(--text-muted)', margin: '4px 0 0' }}>Discord: <strong style={{ color: '#fff' }}>{user.discordUsername}</strong></p>
            <p style={{ color: 'var(--text-muted)', fontSize: '12px', margin: '4px 0 0' }}>Country: {user.country || 'N/A'}</p>
          </div>
        </div>

        {/* Bio */}
        <div>
          <h4 style={{ margin: '0 0 8px', color: 'var(--accent-cyan)' }}>BIO DESCRIPTION</h4>
          <p style={{ background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '6px', margin: 0 }}>
            {user.bio || 'This user has not written a bio yet.'}
          </p>
        </div>

        {/* Game Profiles */}
        <div>
          <h4 style={{ margin: '0 0 12px', color: 'var(--accent-cyan)' }}>GAME SPECIFIC STATS</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            {gameProfiles.map((gp) => (
              <div key={gp._id} style={{ border: '1px solid var(--border-glass)', padding: '16px', borderRadius: '8px', background: 'rgba(0,0,0,0.2)' }}>
                <h5 style={{ margin: '0 0 8px', fontSize: '15px', color: '#fff' }}>{gp.gameName}</h5>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>UID:</span>
                    <span>{gp.gameUID}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Rank:</span>
                    <span style={{ color: 'var(--accent-cyan)', fontWeight: '600' }}>{gp.rank || 'N/A'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Level:</span>
                    <span>{gp.level}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Region:</span>
                    <span>{gp.region || 'N/A'}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Remove Button */}
        <div style={{ marginTop: 'auto', paddingTop: '20px', borderTop: '1px solid var(--border-glass)' }}>
          <button className="btn-danger" onClick={handleRemoveFriend}>
            REMOVE FRIEND
          </button>
        </div>
      </div>
    </div>
  );
};

export default FriendProfile;
