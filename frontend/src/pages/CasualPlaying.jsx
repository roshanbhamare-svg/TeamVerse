import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';

const CasualPlaying = () => {
  const { gameProfileId } = useParams();
  const navigate = useNavigate();

  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState('Public');
  const [maxMembers, setMaxMembers] = useState(5);
  const [error, setError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const fetchMyCasualTeams = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/game/${gameProfileId}/casual-team/my-teams`);
      if (response.data && response.data.data) {
        setTeams(response.data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyCasualTeams();
  }, [gameProfileId]);

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    setError('');
    setFormLoading(true);

    try {
      await api.post(`/game/${gameProfileId}/casual-team`, {
        name,
        description,
        visibility,
        maxMembers: Number(maxMembers)
      });
      setIsModalOpen(false);
      setName('');
      setDescription('');
      fetchMyCasualTeams();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create team');
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 className="neon-text-purple" style={{ margin: 0 }}>CASUAL SQUADS</h2>
          <p style={{ color: 'var(--text-muted)', margin: '4px 0 0' }}>Join, view, or create squads specifically for casual matches.</p>
        </div>
        <button className="btn-cyan" onClick={() => setIsModalOpen(true)}>+ CREATE SQUAD</button>
      </div>

      {loading && <p style={{ color: 'var(--text-muted)' }}>Loading casual squads...</p>}

      {!loading && teams.length === 0 && (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center' }}>
          <h4>NO CASUAL SQUADS FOUND</h4>
          <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>Create your first squad or check incoming invites to join others.</p>
          <button className="btn-primary" onClick={() => setIsModalOpen(true)}>Create Squad</button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
        {teams.map((team) => (
          <div
            key={team._id}
            className="glass-panel"
            onClick={() => navigate(`/game/${gameProfileId}/casual-team/${team._id}`)}
            style={{
              padding: '24px',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-3px)';
              e.currentTarget.style.boxShadow = 'var(--shadow-neon)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ margin: 0, color: '#fff', fontSize: '18px' }}>{team.name}</h4>
              <span style={{ fontSize: '11px', background: 'rgba(157, 78, 221, 0.15)', color: 'var(--accent-purple-glow)', padding: '2px 8px', borderRadius: '4px' }}>
                {team.visibility}
              </span>
            </div>
            
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', minHeight: '40px', margin: 0 }}>
              {team.description || 'No description provided.'}
            </p>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', borderTop: '1px solid var(--border-glass)', paddingTop: '12px' }}>
              <span>Members: <strong>{team.members?.length} / {team.maxMembers}</strong></span>
              <span>Leader: <strong>{team.leader?.username}</strong></span>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.8)', zIndex: 999,
          display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px'
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px', padding: '30px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 className="neon-text-purple" style={{ margin: 0 }}>CREATE CASUAL TEAM</h3>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', fontSize: '24px', cursor: 'pointer' }}>&times;</button>
            </div>

            {error && <div className="error-banner">{error}</div>}

            <form onSubmit={handleCreateTeam} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label>Team Name</label>
                <input type="text" className="glass-input" placeholder="e.g. Alpha Squad" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label>Description</label>
                <textarea className="glass-input" rows="3" placeholder="Squad description..." value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Max Members</label>
                  <input type="number" className="glass-input" value={maxMembers} onChange={(e) => setMaxMembers(e.target.value)} min="2" max="20" required />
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
                  {formLoading ? 'Creating...' : 'CREATE SQUAD'}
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

export default CasualPlaying;
